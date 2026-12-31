import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import type { Repository } from 'typeorm';
import type { CreateUserInput, User, UserRepository } from '../domain/user';
import { UserEntity } from './user.entity';

const toUser = (e: UserEntity): User => ({ ...e });

@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(@InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>) {}
  async findByEmail(email: string) {
    const e = await this.repo.findOne({ where: { email: email.toLowerCase() } });
    return e ? toUser(e) : null;
  }
  async findById(id: string) {
    const e = await this.repo.findOne({ where: { id } });
    return e ? toUser(e) : null;
  }
  async create(input: CreateUserInput) {
    const e = this.repo.create({ id: randomUUID(), ...input, email: input.email.toLowerCase() });
    return toUser(await this.repo.save(e));
  }
}

/** Fake para testes (NODE_ENV=test), sem banco. */
@Injectable()
export class InMemoryUserRepository implements UserRepository {
  readonly users: User[] = [];
  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }
  async findById(id: string) { return this.users.find((u) => u.id === id) ?? null; }
  async create(input: CreateUserInput) {
    const now = new Date();
    const user: User = { id: randomUUID(), ...input, email: input.email.toLowerCase(), createdAt: now, updatedAt: now };
    this.users.push(user);
    return user;
  }
}
