import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { In, type Repository } from 'typeorm';
import type {
  Category, CategoryRepository, CreateCategoryInput, CreateProductInput,
  Product, ProductRepository, UpdateCategoryInput, UpdateProductInput,
} from '../domain/catalog';
import { CategoryEntity, ProductAddonEntity, ProductEntity } from './catalog.entities';

const isUuid = (v?: string): v is string =>
  !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const addonId = (id?: string) => (isUuid(id) ? id : randomUUID());

const toCategory = (e: CategoryEntity): Category => ({ ...e });
const toProduct = (e: ProductEntity): Product => ({
  ...e, addons: (e.addons ?? []).map((a) => ({ id: a.id, name: a.name, priceCents: a.priceCents })),
});

@Injectable()
export class TypeOrmCategoryRepository implements CategoryRepository {
  constructor(@InjectRepository(CategoryEntity) private readonly repo: Repository<CategoryEntity>) {}
  async findAllByStore(storeId: string) {
    return (await this.repo.find({ where: { storeId }, order: { position: 'ASC', createdAt: 'ASC' } })).map(toCategory);
  }
  async findByIdAndStore(id: string, storeId: string) {
    const e = await this.repo.findOne({ where: { id, storeId } });
    return e ? toCategory(e) : null;
  }
  async create(input: CreateCategoryInput) {
    const position = input.position ?? (await this.repo.count({ where: { storeId: input.storeId } }));
    return toCategory(await this.repo.save(this.repo.create({ id: randomUUID(), ...input, position })));
  }
  async update(id: string, storeId: string, input: UpdateCategoryInput) {
    const e = await this.repo.findOne({ where: { id, storeId } });
    if (!e) return null;
    Object.assign(e, input);
    return toCategory(await this.repo.save(e));
  }
  async delete(id: string, storeId: string) {
    return (await this.repo.delete({ id, storeId })).affected === 1;
  }
}

@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(
    @InjectRepository(ProductEntity) private readonly repo: Repository<ProductEntity>,
    @InjectRepository(ProductAddonEntity) private readonly addons: Repository<ProductAddonEntity>,
  ) {}
  async findAllByStore(storeId: string) {
    return (await this.repo.find({ where: { storeId }, order: { createdAt: 'ASC' } })).map(toProduct);
  }
  async findByIdAndStore(id: string, storeId: string) {
    const e = await this.repo.findOne({ where: { id, storeId } });
    return e ? toProduct(e) : null;
  }
  async findByIdsAndStore(ids: string[], storeId: string) {
    if (!ids.length) return [];
    return (await this.repo.find({ where: { id: In(ids), storeId } })).map(toProduct);
  }
  async countByStore(storeId: string) { return this.repo.count({ where: { storeId } }); }
  async create(input: CreateProductInput) {
    const e = this.repo.create({
      id: randomUUID(), description: '', oldPriceCents: null, image: '', tag: null, active: true,
      ...input,
      addons: (input.addons ?? []).map((a) => ({ id: addonId(a.id), name: a.name, priceCents: a.priceCents })),
    } as ProductEntity);
    return toProduct(await this.repo.save(e));
  }
  async update(id: string, storeId: string, input: UpdateProductInput) {
    const e = await this.repo.findOne({ where: { id, storeId } });
    if (!e) return null;
    const { addons, ...rest } = input;
    Object.assign(e, rest);
    if (addons !== undefined) {
      await this.addons.delete({ productId: id });
      e.addons = addons.map((a) => this.addons.create({ id: addonId(a.id), productId: id, name: a.name, priceCents: a.priceCents }));
    }
    return toProduct(await this.repo.save(e));
  }
  async delete(id: string, storeId: string) {
    return (await this.repo.delete({ id, storeId })).affected === 1;
  }
  async reassignCategory(storeId: string, fromCategoryId: string, toCategoryId: string) {
    await this.repo.update({ storeId, categoryId: fromCategoryId }, { categoryId: toCategoryId });
  }
}

@Injectable()
export class InMemoryCategoryRepository implements CategoryRepository {
  readonly categories: Category[] = [];
  async findAllByStore(storeId: string) {
    return this.categories.filter((c) => c.storeId === storeId)
      .sort((a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime());
  }
  async findByIdAndStore(id: string, storeId: string) {
    return this.categories.find((c) => c.id === id && c.storeId === storeId) ?? null;
  }
  async create(input: CreateCategoryInput) {
    const now = new Date();
    const c: Category = {
      id: randomUUID(), storeId: input.storeId, name: input.name,
      position: input.position ?? this.categories.filter((x) => x.storeId === input.storeId).length,
      createdAt: now, updatedAt: now,
    };
    this.categories.push(c);
    return c;
  }
  async update(id: string, storeId: string, input: UpdateCategoryInput) {
    const c = await this.findByIdAndStore(id, storeId);
    if (!c) return null;
    Object.assign(c, input, { updatedAt: new Date() });
    return c;
  }
  async delete(id: string, storeId: string) {
    const i = this.categories.findIndex((c) => c.id === id && c.storeId === storeId);
    if (i < 0) return false;
    this.categories.splice(i, 1);
    return true;
  }
}

@Injectable()
export class InMemoryProductRepository implements ProductRepository {
  readonly products: Product[] = [];
  async findAllByStore(storeId: string) { return this.products.filter((p) => p.storeId === storeId); }
  async findByIdAndStore(id: string, storeId: string) {
    return this.products.find((p) => p.id === id && p.storeId === storeId) ?? null;
  }
  async findByIdsAndStore(ids: string[], storeId: string) {
    return this.products.filter((p) => p.storeId === storeId && ids.includes(p.id));
  }
  async countByStore(storeId: string) { return this.products.filter((p) => p.storeId === storeId).length; }
  async create(input: CreateProductInput) {
    const now = new Date();
    const p: Product = {
      id: randomUUID(), description: '', oldPriceCents: null, image: '', tag: null, active: true,
      ...input,
      addons: (input.addons ?? []).map((a) => ({ id: addonId(a.id), name: a.name, priceCents: a.priceCents })),
      createdAt: now, updatedAt: now,
    };
    this.products.push(p);
    return p;
  }
  async update(id: string, storeId: string, input: UpdateProductInput) {
    const p = await this.findByIdAndStore(id, storeId);
    if (!p) return null;
    const { addons, ...rest } = input;
    Object.assign(p, rest, { updatedAt: new Date() });
    if (addons !== undefined) {
      p.addons = addons.map((a) => ({ id: addonId(a.id), name: a.name, priceCents: a.priceCents }));
    }
    return p;
  }
  async delete(id: string, storeId: string) {
    const i = this.products.findIndex((p) => p.id === id && p.storeId === storeId);
    if (i < 0) return false;
    this.products.splice(i, 1);
    return true;
  }
  async reassignCategory(storeId: string, fromCategoryId: string, toCategoryId: string) {
    for (const p of this.products) {
      if (p.storeId === storeId && p.categoryId === fromCategoryId) p.categoryId = toCategoryId;
    }
  }
}
