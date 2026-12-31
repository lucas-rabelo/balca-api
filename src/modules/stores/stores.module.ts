import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { STORE_REPOSITORY } from './domain/store';
import { InMemoryStoreRepository, TypeOrmStoreRepository } from './infrastructure/store.repositories';
import { StoreEntity } from './infrastructure/store.entity';

const isTest = process.env.NODE_ENV === 'test';
/** So o repositorio de lojas; controllers ficam em admin/catalog (evita ciclo). */
@Module({
  imports: isTest ? [] : [TypeOrmModule.forFeature([StoreEntity])],
  providers: [{ provide: STORE_REPOSITORY, useClass: isTest ? InMemoryStoreRepository : TypeOrmStoreRepository }],
  exports: [STORE_REPOSITORY],
})
export class StoresModule {}
