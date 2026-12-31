import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { stripUndefined } from '../../../common/strip-undefined';
import { PRODUCT_REPOSITORY, type ProductRepository } from '../../catalog/domain/catalog';
import type { AuthenticatedUser } from '../../auth/domain/authenticated-user';
import {
  patchToStoreInput, toStoreView, STORE_REPOSITORY,
  type StorePatch, type StoreRepository,
} from '../domain/store';

/** /stores/me: lojista ve/edita a propria loja; admin usa /admin/stores (403 aqui). */
@Injectable()
export class GetMyStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute(user: AuthenticatedUser) {
    if (user.role !== 'lojista' || !user.storeId) {
      throw new ForbiddenException('Admin acessa lojas por /admin/stores');
    }
    const store = await this.stores.findById(user.storeId);
    if (!store) throw new NotFoundException('Loja não encontrada');
    return toStoreView(store, await this.products.countByStore(store.id));
  }
}

@Injectable()
export class UpdateMyStoreUseCase {
  constructor(
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}
  async execute(user: AuthenticatedUser, patch: StorePatch) {
    if (user.role !== 'lojista' || !user.storeId) {
      throw new ForbiddenException('Admin acessa lojas por /admin/stores');
    }
    // plan/status/slug/email sao so do admin: ignorados se o lojista enviar.
    const { plan: _plan, status: _status, slug: _slug, email: _email, ...allowed } = patch;
    const clean = stripUndefined(allowed as Record<string, unknown>) as StorePatch;
    const updated = await this.stores.update(user.storeId, patchToStoreInput(clean));
    if (!updated) throw new NotFoundException('Loja não encontrada');
    return toStoreView(updated, await this.products.countByStore(updated.id));
  }
}
