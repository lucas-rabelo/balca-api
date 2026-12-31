import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import type { RefreshToken, RefreshTokenRepository } from '../domain/refresh-token';
import { RefreshTokenEntity } from './refresh-token.entity';

@Injectable()
export class TypeOrmRefreshTokenRepository implements RefreshTokenRepository {
  constructor(@InjectRepository(RefreshTokenEntity) private readonly repo: Repository<RefreshTokenEntity>) {}
  async create(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<RefreshToken> {
    const e = this.repo.create({ ...input, id: randomUUID(), revokedAt: null });
    return (await this.repo.save(e)) as RefreshToken;
  }
  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return (await this.repo.findOne({ where: { tokenHash } })) as RefreshToken | null;
  }
  async revokeById(id: string): Promise<void> {
    await this.repo.update({ id, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
  async revokeAllForUser(userId: string): Promise<void> {
    await this.repo.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
