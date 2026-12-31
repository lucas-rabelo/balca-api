import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { toCents } from '../../../common/money';
import { stripUndefined } from '../../../common/strip-undefined';
import {
  STORE_REPOSITORY, toPublicStoreView, type StoreRepository,
} from '../../stores/domain/store';
import {
  CATEGORY_REPOSITORY, PRODUCT_REPOSITORY, toCategoryView, toProductView,
  type CategoryRepository, type CreateProductInput, type Product,
  type ProductRepository, type UpdateProductInput,
} from '../domain/catalog';

/** Entrada de produto na API (dinheiro em reais; convertido p/ centavos aqui). */
export interface ProductInput {
  name?: string; description?: string; price?: number; oldPrice?: number | null;
  categoryId?: string; image?: string; tag?: string | null; active?: boolean;
  addons?: Array<{ id?: string; name: string; price: number }>;
}
function toProductRepoInput(input: ProductInput): Partial<CreateProductInput> {
  const { price, oldPrice, addons, ...rest } = stripUndefined(input as Record<string, unknown>) as ProductInput;
  const out: Partial<CreateProductInput> = { ...rest };
  if (price !== undefined) out.priceCents = toCents(price);
  if (oldPrice !== undefined) out.oldPriceCents = oldPrice === null ? null : toCents(oldPrice);
  if (addons !== undefined) {
    out.addons = addons.map((a) => ({ id: a.id, name: a.name, priceCents: toCents(a.price) }));
  }
  return out;
}

async function categoryNames(categories: CategoryRepository, storeId: string) {
  const list = await categories.findAllByStore(storeId);
  return new Map(list.map((c) => [c.id, c.name]));
}
const view = (p: Product, names: Map<string, string>) =>
  toProductView(p, names.get(p.categoryId) ?? '');

@Injectable()
export class ListCategoriesUseCase {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository) {}
  async execute(storeId: string) {
    return (await this.categories.findAllByStore(storeId)).map(toCategoryView);
  }
}
@Injectable()
export class CreateCategoryUseCase {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository) {}
  async execute(storeId: string, input: { name: string; position?: number }) {
    return toCategoryView(await this.categories.create({ storeId, ...stripUndefined(input as Record<string, unknown>) } as { storeId: string; name: string; position?: number }));
  }
}
@Injectable()
export class UpdateCategoryUseCase {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository) {}
  async execute(storeId: string, id: string, input: { name?: string; position?: number }) {
    const updated = await this.categories.update(id, storeId, stripUndefined(input as Record<string, unknown>));
    if (!updated) throw new NotFoundException('Categoria não encontrada');
    return toCategoryView(updated);
  }
}
@Injectable()
export class DeleteCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  /** Excluir categoria move os produtos para "Outros" (criada se preciso). */
  async execute(storeId: string, id: string) {
    const target = await this.categories.findByIdAndStore(id, storeId);
    if (!target) throw new NotFoundException('Categoria não encontrada');
    const all = await this.categories.findAllByStore(storeId);
    let outros = all.find((c) => c.id !== id && c.name.toLowerCase() === 'outros');
    if (!outros) {
      outros = target.name.toLowerCase() === 'outros'
        ? await this.categories.create({ storeId, name: 'Outros' })
        : await this.categories.create({ storeId, name: 'Outros' });
    }
    await this.products.reassignCategory(storeId, id, outros.id);
    await this.categories.delete(id, storeId);
    return { ok: true };
  }
}

@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
  ) {}
  async execute(storeId: string) {
    const [products, names] = await Promise.all([
      this.products.findAllByStore(storeId), categoryNames(this.categories, storeId),
    ]);
    return products.map((p) => view(p, names));
  }
}
@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
  ) {}
  async execute(storeId: string, input: ProductInput & { name: string; price: number; categoryId: string }) {
    const category = await this.categories.findByIdAndStore(input.categoryId, storeId);
    if (!category) throw new NotFoundException('Categoria não encontrada');
    const created = await this.products.create({
      ...(toProductRepoInput(input) as CreateProductInput), storeId,
    });
    return view(created, new Map([[category.id, category.name]]));
  }
}
@Injectable()
export class UpdateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
  ) {}
  async execute(storeId: string, id: string, input: ProductInput) {
    if (input.categoryId && !(await this.categories.findByIdAndStore(input.categoryId, storeId))) {
      throw new NotFoundException('Categoria não encontrada');
    }
    const updated = await this.products.update(id, storeId, toProductRepoInput(input) as UpdateProductInput);
    if (!updated) throw new NotFoundException('Produto não encontrado');
    return view(updated, await categoryNames(this.categories, storeId));
  }
}
@Injectable()
export class DeleteProductUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}
  async execute(storeId: string, id: string) {
    if (!(await this.products.delete(id, storeId))) throw new NotFoundException('Produto não encontrado');
    return { ok: true };
  }
}

/**
 * Vitrine publica (sem auth). Loja pausada/fechada/Presença ainda retorna,
 * com ordersEnabled=false (o front mostra o aviso / vitrine de consulta).
 * So produtos active=true; nenhum dado interno (email/ownerName).
 */
@Injectable()
export class GetPublicStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute(slug: string) {
    const store = await this.stores.findBySlug(slug);
    if (!store) throw new NotFoundException('Loja não encontrada');
    const [categories, products] = await Promise.all([
      this.categories.findAllByStore(store.id),
      this.products.findAllByStore(store.id),
    ]);
    const names = new Map(categories.map((c) => [c.id, c.name]));
    return {
      ...toPublicStoreView(store),
      categories: categories.map(toCategoryView),
      products: products.filter((p) => p.active).map((p) => view(p, names)),
    };
  }
}
