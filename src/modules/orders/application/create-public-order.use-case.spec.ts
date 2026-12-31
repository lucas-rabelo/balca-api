import { InMemoryCategoryRepository, InMemoryProductRepository } from '../../catalog/infrastructure/catalog.repositories';
import type { PlanName } from '../../stores/domain/store';
import { InMemoryStoreRepository } from '../../stores/infrastructure/store.repositories';
import { InMemoryOrderRepository } from '../infrastructure/order.repositories';
import { CreatePublicOrderUseCase } from './create-public-order.use-case';

async function setup(plan: PlanName = 'Catálogo', extra: Record<string, unknown> = {}) {
  const stores = new InMemoryStoreRepository();
  const products = new InMemoryProductRepository();
  const categories = new InMemoryCategoryRepository();
  const orders = new InMemoryOrderRepository();
  const store = await stores.create({
    slug: 'pizzaria-modelo', name: 'Pizzaria Modelo', segment: 'Pizzaria',
    ownerName: 'Equipe', email: 'loja@pizzaria-modelo.balca.app.br',
    whatsapp: '5516999999999', plan, deliveryFeeCents: 600,
    minOrderCents: 3000, freeDeliveryAboveCents: 12000, ...extra,
  } as any);
  const cat = await categories.create({ storeId: store.id, name: 'Pizzas' });
  const pizza = await products.create({
    storeId: store.id, categoryId: cat.id, name: 'Pizza Calabresa', priceCents: 4990,
    addons: [{ name: 'Borda de catupiry', priceCents: 900 }],
  });
  const paused = await products.create({
    storeId: store.id, categoryId: cat.id, name: 'Pausado', priceCents: 1000, active: false,
  });
  return { stores, products, orders, store, pizza, paused, useCase: new CreatePublicOrderUseCase(stores, products, orders) };
}
const base = { customerName: 'Maria', fulfillment: 'entrega' as const, address: 'Rua A, 1', payment: 'Pix' as const };

describe('CreatePublicOrderUseCase', () => {
  it('recalcula no servidor: produto + adicional + taxa', async () => {
    const { useCase, pizza, orders } = await setup();
    const r = await useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: pizza.id, quantity: 1, addonIds: [pizza.addons[0].id] }],
    });
    expect(r.subtotal).toBe(58.9);
    expect(r.deliveryFee).toBe(6);
    expect(r.total).toBe(64.9);
    expect(r.whatsappMessage).toContain('Pizza Calabresa');
    expect(r.whatsappUrl).toContain('https://wa.me/5516999999999?text=');
    expect(orders.orders).toHaveLength(1);
    expect(orders.orders[0].totalCents).toBe(6490);
  });
  it('entrega gratis acima do limite e retirada sem taxa', async () => {
    const { useCase, pizza } = await setup();
    const free = await useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: pizza.id, quantity: 3 }],
    });
    expect(free.deliveryFee).toBe(0);
    const pickup = await useCase.execute('pizzaria-modelo', {
      customerName: 'Maria', fulfillment: 'retirada', payment: 'Dinheiro', changeFor: 100,
      items: [{ productId: pizza.id, quantity: 1 }],
    });
    expect(pickup.deliveryFee).toBe(0);
    expect(pickup.total).toBe(49.9);
  });
  it('plano Presença nao aceita pedido (403)', async () => {
    const { useCase, pizza } = await setup('Presença');
    await expect(useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: pizza.id, quantity: 1 }],
    })).rejects.toMatchObject({ status: 403 });
  });
  it('loja pausada ou fechada nao aceita pedido (403)', async () => {
    const pausedStore = await setup('Catálogo', { status: 'pausada' });
    await expect(pausedStore.useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: pausedStore.pizza.id, quantity: 1 }],
    })).rejects.toMatchObject({ status: 403 });
    const closed = await setup('Catálogo', { open: false });
    await expect(closed.useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: closed.pizza.id, quantity: 1 }],
    })).rejects.toMatchObject({ status: 403 });
  });
  it('pedido minimo, produto pausado e adicional invalido (422)', async () => {
    const { useCase, pizza, paused } = await setup();
    await expect(useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: paused.id, quantity: 1 }],
    })).rejects.toMatchObject({ status: 422 });
    await expect(useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: pizza.id, quantity: 1, addonIds: ['00000000-0000-4000-8000-000000000000'] }],
    })).rejects.toMatchObject({ status: 422 });
    const cheap = await setup('Catálogo', { minOrderCents: 99900 });
    await expect(cheap.useCase.execute('pizzaria-modelo', {
      ...base, items: [{ productId: cheap.pizza.id, quantity: 1 }],
    })).rejects.toMatchObject({ status: 422 });
  });
});
