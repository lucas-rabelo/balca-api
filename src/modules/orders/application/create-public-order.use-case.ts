import {
  BadRequestException, ForbiddenException, Inject, Injectable,
  NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import { formatBRL, toCents, toReais } from '../../../common/money';
import { PRODUCT_REPOSITORY, type ProductRepository } from '../../catalog/domain/catalog';
import {
  planHasOrders, STORE_REPOSITORY, type Store, type StoreRepository,
} from '../../stores/domain/store';
import {
  ORDER_REPOSITORY, type Fulfillment, type OrderRepository, type Payment,
} from '../domain/order';

export interface CreatePublicOrderItemInput {
  productId: string; quantity: number; addonIds?: string[]; note?: string;
}
export interface CreatePublicOrderInput {
  customerName: string; customerPhone?: string; fulfillment: Fulfillment;
  address?: string; payment: Payment; changeFor?: number;
  items: CreatePublicOrderItemInput[];
}

interface Line {
  productId: string; productName: string; unitPriceCents: number; quantity: number;
  note: string | null; addons: Array<{ id: string; name: string; priceCents: number }>;
  lineTotalCents: number;
}

/**
 * Pedido publico: servidor recalcula tudo a partir do banco (precos do cliente
 * sao ignorados — nem fazem parte do DTO), valida plano/status/aberto, pedido
 * minimo, taxa e entrega gratis, persiste e monta a mensagem de WhatsApp.
 */
@Injectable()
export class CreatePublicOrderUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(slug: string, input: CreatePublicOrderInput) {
    const store = await this.stores.findBySlug(slug);
    if (!store) throw new NotFoundException('Loja não encontrada');
    if (!planHasOrders(store.plan)) {
      throw new ForbiddenException('Esta loja está no plano Presença: vitrine para consulta, sem pedido online. Chame no WhatsApp.');
    }
    if (store.status === 'pausada') throw new ForbiddenException('Loja pausada no momento.');
    if (!store.open) throw new ForbiddenException('Loja fechada no momento.');
    if (!input.items?.length) throw new BadRequestException('Pedido sem itens');
    if (input.fulfillment === 'entrega' && !input.address?.trim()) {
      throw new BadRequestException('Endereço obrigatório para entrega');
    }

    const ids = [...new Set(input.items.map((i) => i.productId))];
    const found = await this.products.findByIdsAndStore(ids, store.id);
    const byId = new Map(found.map((p) => [p.id, p]));

    const lines: Line[] = input.items.map((item) => {
      const product = byId.get(item.productId);
      if (!product || !product.active) {
        throw new UnprocessableEntityException(`Produto indisponível: ${item.productId}`);
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
        throw new UnprocessableEntityException('Quantidade inválida');
      }
      const addonIds = [...new Set(item.addonIds ?? [])];
      const addons = addonIds.map((addonId) => {
        const addon = product.addons.find((a) => a.id === addonId);
        if (!addon) throw new UnprocessableEntityException('Adicional inválido para este produto');
        return { id: addon.id, name: addon.name, priceCents: addon.priceCents };
      });
      const unitPriceCents = product.priceCents;
      const addonsCents = addons.reduce((s, a) => s + a.priceCents, 0);
      return {
        productId: product.id, productName: product.name, unitPriceCents,
        quantity: item.quantity, note: item.note?.trim() ? item.note.trim() : null,
        addons, lineTotalCents: (unitPriceCents + addonsCents) * item.quantity,
      };
    });

    const subtotalCents = lines.reduce((s, l) => s + l.lineTotalCents, 0);
    if (subtotalCents < store.minOrderCents) {
      throw new UnprocessableEntityException(
        `Pedido mínimo de ${formatBRL(store.minOrderCents)} não atingido`,
      );
    }
    const freeDelivery = store.freeDeliveryAboveCents !== null
      && subtotalCents >= store.freeDeliveryAboveCents;
    const deliveryFeeCents = input.fulfillment === 'entrega' && !freeDelivery
      ? store.deliveryFeeCents : 0;
    const totalCents = subtotalCents + deliveryFeeCents;

    const changeForCents = input.changeFor !== undefined ? toCents(input.changeFor) : null;
    if (input.payment === 'Dinheiro' && changeForCents !== null && changeForCents < totalCents) {
      throw new UnprocessableEntityException('Valor para troco menor que o total');
    }

    const order = await this.orders.create({
      storeId: store.id, customerName: input.customerName,
      customerPhone: input.customerPhone ?? null, fulfillment: input.fulfillment,
      address: input.fulfillment === 'entrega' ? input.address!.trim() : null,
      payment: input.payment, changeForCents,
      subtotalCents, deliveryFeeCents, totalCents, status: 'pending', items: lines,
    });

    const whatsappMessage = this.buildMessage(store, input, lines, subtotalCents, deliveryFeeCents, totalCents);
    return {
      orderId: order.id,
      subtotal: toReais(subtotalCents),
      deliveryFee: toReais(deliveryFeeCents),
      total: toReais(totalCents),
      whatsappMessage,
      whatsappUrl: `https://wa.me/${store.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappMessage)}`,
    };
  }

  private buildMessage(
    store: Store, input: CreatePublicOrderInput, lines: Line[],
    subtotalCents: number, deliveryFeeCents: number, totalCents: number,
  ): string {
    const out: string[] = [`*Novo pedido — ${store.name}*`, ''];
    for (const l of lines) {
      out.push(`${l.quantity}x ${l.productName} — ${formatBRL(l.lineTotalCents)}`);
      for (const a of l.addons) out.push(`   + ${a.name} (${formatBRL(a.priceCents)})`);
      if (l.note) out.push(`   Obs: ${l.note}`);
    }
    out.push('', `Subtotal: ${formatBRL(subtotalCents)}`);
    if (input.fulfillment === 'entrega') {
      out.push(deliveryFeeCents === 0 ? 'Entrega: grátis' : `Entrega: ${formatBRL(deliveryFeeCents)}`);
    } else {
      out.push('Retirada no local');
    }
    out.push(`*Total: ${formatBRL(totalCents)}*`, '');
    out.push(`Nome: ${input.customerName}`);
    if (input.customerPhone) out.push(`Telefone: ${input.customerPhone}`);
    out.push(input.fulfillment === 'entrega'
      ? `Endereço: ${input.address}`
      : 'Vou retirar no balcão');
    out.push(`Pagamento: ${input.payment}${
      input.payment === 'Dinheiro' && input.changeFor !== undefined
        ? ` (troco para ${formatBRL(toCents(input.changeFor))})` : ''
    }`);
    out.push('', 'Pedido feito pelo Balca');
    return out.join('\n');
  }
}
