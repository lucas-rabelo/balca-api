import { toCents, toReais, toReaisOrNull } from '../../../common/money';

export type PlanName = 'Presença' | 'Catálogo' | 'Loja online';
export const PLAN_NAMES: PlanName[] = ['Presença', 'Catálogo', 'Loja online'];
export type StoreStatus = 'ativa' | 'pausada';
export const STORE_STATUSES: StoreStatus[] = ['ativa', 'pausada'];

/** Presença = vitrine de consulta, sem carrinho/pedido. */
export const planHasOrders = (plan: PlanName): boolean => plan !== 'Presença';

export interface Store {
  id: string; slug: string; name: string; segment: string; tagline: string;
  ownerName: string; email: string; whatsapp: string;
  plan: PlanName; status: StoreStatus; open: boolean;
  color: string; cover: string; address: string; hours: string; promo: string;
  deliveryFeeCents: number; deliveryTime: string;
  minOrderCents: number; freeDeliveryAboveCents: number | null;
  createdAt: Date; updatedAt: Date;
}
export interface CreateStoreInput {
  slug: string; name: string; segment: string; tagline?: string;
  ownerName: string; email: string; whatsapp: string;
  plan: PlanName; status?: StoreStatus; open?: boolean;
  color?: string; cover?: string; address?: string; hours?: string; promo?: string;
  deliveryFeeCents?: number; deliveryTime?: string;
  minOrderCents?: number; freeDeliveryAboveCents?: number | null;
}
export type UpdateStoreInput = Partial<Omit<CreateStoreInput, 'slug'>> & { slug?: string };

export const STORE_REPOSITORY = Symbol('STORE_REPOSITORY');
export interface StoreRepository {
  findById(id: string): Promise<Store | null>;
  findBySlug(slug: string): Promise<Store | null>;
  findAll(): Promise<Store[]>;
  create(input: CreateStoreInput): Promise<Store>;
  update(id: string, input: UpdateStoreInput): Promise<Store | null>;
}

/** Campos editaveis da loja na API (dinheiro em reais). */
export interface StorePatch {
  name?: string; segment?: string; tagline?: string; ownerName?: string;
  email?: string; whatsapp?: string; plan?: PlanName; status?: StoreStatus;
  slug?: string; open?: boolean; color?: string; cover?: string;
  address?: string; hours?: string; promo?: string;
  deliveryFee?: number; deliveryTime?: string;
  minOrder?: number; freeDeliveryAbove?: number | null;
}
export function patchToStoreInput(p: StorePatch): UpdateStoreInput {
  const { deliveryFee, minOrder, freeDeliveryAbove, ...rest } = p;
  const out: UpdateStoreInput = { ...rest };
  if (deliveryFee !== undefined) out.deliveryFeeCents = toCents(deliveryFee);
  if (minOrder !== undefined) out.minOrderCents = toCents(minOrder);
  if (freeDeliveryAbove !== undefined) {
    out.freeDeliveryAboveCents = freeDeliveryAbove === null ? null : toCents(freeDeliveryAbove);
  }
  return out;
}

/** Allowlist admin/lojista (inclui dados internos do cliente). */
export const toStoreView = (s: Store, productCount: number) => ({
  id: s.id, slug: s.slug, name: s.name, segment: s.segment, tagline: s.tagline,
  ownerName: s.ownerName, email: s.email, whatsapp: s.whatsapp,
  plan: s.plan, status: s.status, open: s.open, color: s.color, cover: s.cover,
  address: s.address, hours: s.hours, promo: s.promo,
  deliveryFee: toReais(s.deliveryFeeCents), deliveryTime: s.deliveryTime,
  minOrder: toReais(s.minOrderCents),
  freeDeliveryAbove: toReaisOrNull(s.freeDeliveryAboveCents),
  productCount, createdAt: s.createdAt.toISOString(),
});

/** Allowlist publica: sem email/ownerName (dados internos). */
export const toPublicStoreView = (s: Store) => ({
  id: s.id, slug: s.slug, name: s.name, segment: s.segment, tagline: s.tagline,
  whatsapp: s.whatsapp, plan: s.plan, status: s.status, open: s.open,
  color: s.color, cover: s.cover, address: s.address, hours: s.hours, promo: s.promo,
  deliveryFee: toReais(s.deliveryFeeCents), deliveryTime: s.deliveryTime,
  minOrder: toReais(s.minOrderCents),
  freeDeliveryAbove: toReaisOrNull(s.freeDeliveryAboveCents),
  ordersEnabled: planHasOrders(s.plan) && s.status === 'ativa' && s.open,
});

export interface SegmentTemplate { segment: string; cover: string; color: string; categories: string[]; }
/** Templates de categorias ao cadastrar cliente (mesmos da demonstracao). */
export const SEGMENT_TEMPLATES: SegmentTemplate[] = [
  { segment: 'Pizzaria', cover: '/images/cover-pizzaria.jpg', color: '#c2410c', categories: ['Pizzas', 'Bordas e adicionais', 'Bebidas', 'Sobremesas'] },
  { segment: 'Hortifruti', cover: '/images/cover-hortifruti.jpg', color: '#12824e', categories: ['Frutas', 'Verduras', 'Mercearia', 'Ofertas da semana'] },
  { segment: 'Pet shop', cover: '/images/cover-pet.jpg', color: '#7c3aed', categories: ['Rações', 'Brinquedos', 'Higiene', 'Petiscos'] },
  { segment: 'Padaria', cover: '/images/cesta.jpg', color: '#92400e', categories: ['Pães', 'Bolos e doces', 'Salgados', 'Bebidas'] },
  { segment: 'Lanchonete', cover: '/images/pizza-frango.jpg', color: '#ea580c', categories: ['Lanches', 'Porções', 'Bebidas', 'Sobremesas'] },
  { segment: 'Mercado', cover: '/images/cover-hortifruti.jpg', color: '#2563eb', categories: ['Mercearia', 'Bebidas', 'Limpeza', 'Ofertas'] },
  { segment: 'Loja / varejo', cover: '/images/cesta.jpg', color: '#db2777', categories: ['Novidades', 'Mais vendidos', 'Promoções'] },
];
export const templateForSegment = (segment: string): SegmentTemplate =>
  SEGMENT_TEMPLATES.find((t) => t.segment.toLowerCase() === segment.trim().toLowerCase()) ??
  { segment, cover: '', color: '#12824e', categories: ['Geral'] };

/** Slug a partir do nome: minusculas, sem acento, hifens. */
export function slugify(name: string): string {
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return base || 'loja';
}
