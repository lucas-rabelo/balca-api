import { randomUUID } from 'crypto';
import type { RefreshToken, RefreshTokenRepository } from '../domain/refresh-token';

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  readonly items: RefreshToken[] = [];
  async create(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<RefreshToken> {
    const t: RefreshToken = { ...input, id: randomUUID(), revokedAt: null, createdAt: new Date() };
    this.items.push(t);
    return t;
  }
  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.items.find((t) => t.tokenHash === tokenHash) ?? null;
  }
  async revokeById(id: string): Promise<void> {
    const t = this.items.find((x) => x.id === id);
    if (t && !t.revokedAt) t.revokedAt = new Date();
  }
  async revokeAllForUser(userId: string): Promise<void> {
    for (const t of this.items) if (t.userId === userId && !t.revokedAt) t.revokedAt = new Date();
  }
}
