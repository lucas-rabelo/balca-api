import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import type { Repository } from 'typeorm';
import type { CreateOrderInput, Order, OrderRepository } from '../domain/order';
import { OrderEntity } from './order.entities';

const toOrder = (e: OrderEntity): Order => ({
  ...e, items: (e.items ?? []).map((i) => ({ ...i })),
});

@Injectable()
export class TypeOrmOrderRepository implements OrderRepository {
  constructor(@InjectRepository(OrderEntity) private readonly repo: Repository<OrderEntity>) {}
  async create(input: CreateOrderInput) {
    const e = this.repo.create({
      id: randomUUID(), ...input,
      items: input.items.map((i) => ({ id: randomUUID(), ...i })),
    } as OrderEntity);
    return toOrder(await this.repo.save(e));
  }
  async findById(id: string) {
    const e = await this.repo.findOne({ where: { id }, relations: { items: true } });
    return e ? toOrder(e) : null;
  }
}

@Injectable()
export class InMemoryOrderRepository implements OrderRepository {
  readonly orders: Order[] = [];
  async create(input: CreateOrderInput) {
    const now = new Date();
    const id = randomUUID();
    const order: Order = {
      ...input, id, createdAt: now, updatedAt: now,
      items: input.items.map((i) => ({ ...i, id: randomUUID(), orderId: id })),
    };
    this.orders.push(order);
    return order;
  }
  async findById(id: string) { return this.orders.find((o) => o.id === id) ?? null; }
}
