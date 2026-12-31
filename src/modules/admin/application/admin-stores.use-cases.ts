import {
  ConflictException, Inject, Injectable, NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { stripUndefined } from '../../../common/strip-undefined';
import {
  CATEGORY_REPOSITORY, PRODUCT_REPOSITORY,
  type CategoryRepository, type ProductRepository,
} from '../../catalog/domain/catalog';
import {
  patchToStoreInput, slugify, templateForSegment, toStoreView, STORE_REPOSITORY,
  type PlanName, type StorePatch, type StoreRepository,
} from '../../stores/domain/store';
import { USER_REPOSITORY, type UserRepository } from '../../users/domain/user';

export interface CreateStoreWithOwnerInput {
  name: string; ownerName: string; email: string; password: string;
  whatsapp: string; segment: string; plan: PlanName; slug?: string; color?: string;
}

@Injectable()
export class ListAdminStoresUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute() {
    const stores = await this.stores.findAll();
    return Promise.all(stores.map(async (s) =>
      toStoreView(s, await this.products.countByStore(s.id))));
  }
}

@Injectable()
export class GetAdminStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute(id: string) {
    const store = await this.stores.findById(id);
    if (!store) throw new NotFoundException('Loja não encontrada');
    return toStoreView(store, await this.products.countByStore(id));
  }
}

/** Cria loja + usuario lojista (senha com hash) + categorias-template do segmento. */
@Injectable()
export class CreateAdminStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute(input: CreateStoreWithOwnerInput) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('E-mail já cadastrado');
    }
    let slug: string;
    if (input.slug) {
      slug = input.slug;
      if (await this.stores.findBySlug(slug)) throw new ConflictException('Slug já em uso');
    } else {
      slug = slugify(input.name);
      let n = 2;
      while (await this.stores.findBySlug(slug)) slug = `${slugify(input.name)}-${n++}`;
    }
    const template = templateForSegment(input.segment);
    const store = await this.stores.create({
      slug, name: input.name, ownerName: input.ownerName, email,
      whatsapp: input.whatsapp, segment: input.segment, plan: input.plan,
      color: input.color ?? template.color, cover: template.cover,
    });
    await this.users.create({
      email, name: input.ownerName, role: 'lojista', storeId: store.id,
      passwordHash: await bcrypt.hash(input.password, 10),
    });
    for (const [position, name] of template.categories.entries()) {
      await this.categories.create({ storeId: store.id, name, position });
    }
    return toStoreView(store, await this.products.countByStore(store.id));
  }
}

/** PATCH admin: aceita todos os campos editaveis, incl. plan/status/slug/email. */
@Injectable()
export class UpdateAdminStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}
  async execute(id: string, patch: StorePatch) {
    const current = await this.stores.findById(id);
    if (!current) throw new NotFoundException('Loja não encontrada');
    const clean = stripUndefined(patch as Record<string, unknown>) as StorePatch;
    if (clean.slug && clean.slug !== current.slug && await this.stores.findBySlug(clean.slug)) {
      throw new ConflictException('Slug já em uso');
    }
    if (clean.email && clean.email.toLowerCase() !== current.email) {
      const other = await this.users.findByEmail(clean.email.toLowerCase());
      if (other && other.storeId !== id) throw new ConflictException('E-mail já cadastrado');
    }
    const updated = await this.stores.update(id, patchToStoreInput(clean));
    if (!updated) throw new NotFoundException('Loja não encontrada');
    return toStoreView(updated, await this.products.countByStore(id));
  }
}
