import { toReais, toReaisOrNull } from '../../../common/money';

export interface Category {
  id: string; storeId: string; name: string; position: number;
  createdAt: Date; updatedAt: Date;
}
export interface ProductAddon { id: string; name: string; priceCents: number; }
export interface Product {
  id: string; storeId: string; categoryId: string; name: string;
  description: string; priceCents: number; oldPriceCents: number | null;
  image: string; tag: string | null; active: boolean;
  addons: ProductAddon[]; createdAt: Date; updatedAt: Date;
}
export interface CreateCategoryInput { storeId: string; name: string; position?: number; }
export type UpdateCategoryInput = Partial<Omit<CreateCategoryInput, 'storeId'>>;
export interface AddonInput { id?: string; name: string; priceCents: number; }
export interface CreateProductInput {
  storeId: string; categoryId: string; name: string; description?: string;
  priceCents: number; oldPriceCents?: number | null; image?: string;
  tag?: string | null; active?: boolean; addons?: AddonInput[];
}
export type UpdateProductInput = Partial<Omit<CreateProductInput, 'storeId'>>;

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');
export interface CategoryRepository {
  findAllByStore(storeId: string): Promise<Category[]>;
  findByIdAndStore(id: string, storeId: string): Promise<Category | null>;
  create(input: CreateCategoryInput): Promise<Category>;
  update(id: string, storeId: string, input: UpdateCategoryInput): Promise<Category | null>;
  delete(id: string, storeId: string): Promise<boolean>;
}
export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');
export interface ProductRepository {
  findAllByStore(storeId: string): Promise<Product[]>;
  findByIdAndStore(id: string, storeId: string): Promise<Product | null>;
  findByIdsAndStore(ids: string[], storeId: string): Promise<Product[]>;
  countByStore(storeId: string): Promise<number>;
  create(input: CreateProductInput): Promise<Product>;
  update(id: string, storeId: string, input: UpdateProductInput): Promise<Product | null>;
  delete(id: string, storeId: string): Promise<boolean>;
  /** Move todos os produtos de uma categoria para outra (mesma loja). */
  reassignCategory(storeId: string, fromCategoryId: string, toCategoryId: string): Promise<void>;
}

export const toCategoryView = (c: Category) => ({ id: c.id, name: c.name, position: c.position });
export const toProductView = (p: Product, categoryName: string) => ({
  id: p.id, name: p.name, description: p.description,
  price: toReais(p.priceCents), oldPrice: toReaisOrNull(p.oldPriceCents),
  categoryId: p.categoryId, categoryName, image: p.image, tag: p.tag,
  active: p.active,
  addons: p.addons.map((a) => ({ id: a.id, name: a.name, price: toReais(a.priceCents) })),
});
