import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoresModule } from '../stores/stores.module';
import {
  CreateCategoryUseCase, CreateProductUseCase, DeleteCategoryUseCase, DeleteProductUseCase,
  GetPublicStoreUseCase, ListCategoriesUseCase, ListProductsUseCase,
  UpdateCategoryUseCase, UpdateProductUseCase,
} from './application/catalog.use-cases';
import { CATEGORY_REPOSITORY, PRODUCT_REPOSITORY } from './domain/catalog';
import { CategoryEntity, ProductAddonEntity, ProductEntity } from './infrastructure/catalog.entities';
import {
  InMemoryCategoryRepository, InMemoryProductRepository,
  TypeOrmCategoryRepository, TypeOrmProductRepository,
} from './infrastructure/catalog.repositories';
import { CategoriesController, ProductsController, PublicStoresController } from './presentation/catalog.controller';

const isTest = process.env.NODE_ENV === 'test';
@Module({
  imports: [
    ...(isTest ? [] : [TypeOrmModule.forFeature([CategoryEntity, ProductEntity, ProductAddonEntity])]),
    StoresModule,
  ],
  controllers: [CategoriesController, ProductsController, PublicStoresController],
  providers: [
    { provide: CATEGORY_REPOSITORY, useClass: isTest ? InMemoryCategoryRepository : TypeOrmCategoryRepository },
    { provide: PRODUCT_REPOSITORY, useClass: isTest ? InMemoryProductRepository : TypeOrmProductRepository },
    ListCategoriesUseCase, CreateCategoryUseCase, UpdateCategoryUseCase, DeleteCategoryUseCase,
    ListProductsUseCase, CreateProductUseCase, UpdateProductUseCase, DeleteProductUseCase,
    GetPublicStoreUseCase,
  ],
  exports: [CATEGORY_REPOSITORY, PRODUCT_REPOSITORY],
})
export class CatalogModule {}
