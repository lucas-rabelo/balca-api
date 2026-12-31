import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { StoresModule } from '../stores/stores.module';
import { CreatePublicOrderUseCase } from './application/create-public-order.use-case';
import { ORDER_REPOSITORY } from './domain/order';
import { OrderEntity, OrderItemEntity } from './infrastructure/order.entities';
import { InMemoryOrderRepository, TypeOrmOrderRepository } from './infrastructure/order.repositories';
import { PublicOrdersController } from './presentation/orders.controller';

const isTest = process.env.NODE_ENV === 'test';
@Module({
  imports: [...(isTest ? [] : [TypeOrmModule.forFeature([OrderEntity, OrderItemEntity])]), StoresModule, CatalogModule],
  controllers: [PublicOrdersController],
  providers: [
    { provide: ORDER_REPOSITORY, useClass: isTest ? InMemoryOrderRepository : TypeOrmOrderRepository },
    CreatePublicOrderUseCase,
  ],
  exports: [ORDER_REPOSITORY],
})
export class OrdersModule {}
