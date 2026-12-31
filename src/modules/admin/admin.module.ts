import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { GetMyStoreUseCase, UpdateMyStoreUseCase } from '../stores/application/store.use-cases';
import { StoresController } from '../stores/presentation/stores.controller';
import { StoresModule } from '../stores/stores.module';
import { UsersModule } from '../users/users.module';
import {
  CreateAdminStoreUseCase, GetAdminStoreUseCase, ListAdminStoresUseCase, UpdateAdminStoreUseCase,
} from './application/admin-stores.use-cases';
import { AdminStoresController } from './presentation/admin.controller';

/** Backoffice: /admin/stores (so admin) e /stores/me (lojista). */
@Module({
  imports: [UsersModule, StoresModule, CatalogModule],
  controllers: [AdminStoresController, StoresController],
  providers: [
    ListAdminStoresUseCase, CreateAdminStoreUseCase, GetAdminStoreUseCase, UpdateAdminStoreUseCase,
    GetMyStoreUseCase, UpdateMyStoreUseCase,
  ],
})
export class AdminModule {}
