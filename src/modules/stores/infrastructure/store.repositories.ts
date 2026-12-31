import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import type { Repository } from 'typeorm';
import type { CreateStoreInput, Store, StoreRepository, UpdateStoreInput } from '../domain/store';
import { StoreEntity } from './store.entity';

const defaults = (i: CreateStoreInput) => ({
  tagline: '', status: 'ativa' as const, open: true, color: '#12824e', cover: '',
  address: '', hours: '', promo: '', deliveryFeeCents: 0, deliveryTime: '',
  minOrderCents: 0, freeDeliveryAboveCents: null, ...i,
});
const toStore = (e: StoreEntity): Store => ({ ...e });

@Injectable()
export class TypeOrmStoreRepository implements StoreRepository {
  constructor(@InjectRepository(StoreEntity) private readonly repo: Repository<StoreEntity>) {}
  async findById(id: string) { const e = await this.repo.findOne({ where: { id } }); return e ? toStore(e) : null; }
  async findBySlug(slug: string) { const e = await this.repo.findOne({ where: { slug } }); return e ? toStore(e) : null; }
  async findAll() { return (await this.repo.find({ order: { createdAt: 'ASC' } })).map(toStore); }
  async create(input: CreateStoreInput) {
    const e = this.repo.create({ id: randomUUID(), ...defaults(input), email: input.email.toLowerCase() });
    return toStore(await this.repo.save(e));
  }
  async update(id: string, input: UpdateStoreInput) {
    const e = await this.repo.findOne({ where: { id } });
    if (!e) return null;
    Object.assign(e, input);
    if (input.email) e.email = input.email.toLowerCase();
    return toStore(await this.repo.save(e));
  }
}

@Injectable()
export class InMemoryStoreRepository implements StoreRepository {
  readonly stores: Store[] = [];
  async findById(id: string) { return this.stores.find((s) => s.id === id) ?? null; }
  async findBySlug(slug: string) { return this.stores.find((s) => s.slug === slug) ?? null; }
  async findAll() { return [...this.stores]; }
  async create(input: CreateStoreInput) {
    const now = new Date();
    const store: Store = { id: randomUUID(), ...defaults(input), email: input.email.toLowerCase(), createdAt: now, updatedAt: now };
    this.stores.push(store);
    return store;
  }
  async update(id: string, input: UpdateStoreInput) {
    const s = await this.findById(id);
    if (!s) return null;
    Object.assign(s, input, { updatedAt: new Date() });
    if (input.email) s.email = input.email.toLowerCase();
    return s;
  }
}
