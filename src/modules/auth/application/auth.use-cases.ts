import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { accessTtlSeconds, jwtSecret, refreshTtlSeconds } from '../../../config/env.validation';
import { STORE_REPOSITORY, type StoreRepository } from '../../stores/domain/store';
import { USER_REPOSITORY, type User, type UserRepository } from '../../users/domain/user';
import { REFRESH_TOKEN_REPOSITORY, type RefreshTokenRepository } from '../domain/refresh-token';

/** Allowlist da sessao: nunca passwordHash/tokens. */
export interface PublicUser {
  id: string; email: string; name: string;
  role: 'admin' | 'lojista'; storeId: string | null; storeSlug: string | null;
}
export interface AuthTokens { accessToken: string; refreshToken: string; user: PublicUser; }

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
// Hash descartavel para igualar o tempo de resposta quando o e-mail nao existe.
const DUMMY_HASH = bcrypt.hashSync('balca-dummy-password', 10);

@Injectable()
export class TokenIssuer {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(STORE_REPOSITORY) private readonly stores: StoreRepository,
  ) {}
  async publicUser(user: User): Promise<PublicUser> {
    const store = user.storeId ? await this.stores.findById(user.storeId) : null;
    return {
      id: user.id, email: user.email, name: user.name, role: user.role,
      storeId: user.storeId, storeSlug: store?.slug ?? null,
    };
  }
  async issue(user: User): Promise<AuthTokens> {
    const accessToken = jwt.sign(
      { email: user.email, role: user.role, storeId: user.storeId },
      jwtSecret(),
      { subject: user.id, expiresIn: accessTtlSeconds() },
    );
    // Refresh opaco: so o hash sha256 vai para o banco.
    const refreshToken = randomBytes(48).toString('base64url');
    await this.refreshTokens.create({
      userId: user.id, tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + refreshTtlSeconds() * 1000),
    });
    return { accessToken, refreshToken, user: await this.publicUser(user) };
  }
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly issuer: TokenIssuer,
  ) {}
  /** Login unico: papel vem do usuario (e-mail), sem tabs. Erro generico identico. */
  async execute(email: string, password: string): Promise<AuthTokens> {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    // bcryptjs (JS puro) em vez de argon2 nativo para nao quebrar install sem toolchain.
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Credenciais inválidas');
    return this.issuer.issue(user);
  }
}

@Injectable()
export class RefreshUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    private readonly issuer: TokenIssuer,
  ) {}
  async execute(refreshToken: string | undefined): Promise<AuthTokens> {
    if (!refreshToken) throw new UnauthorizedException('Refresh token ausente');
    const stored = await this.refreshTokens.findByHash(hashToken(refreshToken));
    if (!stored) throw new UnauthorizedException('Refresh token inválido');
    if (stored.revokedAt) {
      // Reuso de token ja rotacionado/revogado: revoga a familia inteira.
      await this.refreshTokens.revokeAllForUser(stored.userId);
      throw new UnauthorizedException('Refresh token reutilizado');
    }
    if (stored.expiresAt.getTime() <= Date.now()) throw new UnauthorizedException('Refresh token expirado');
    const user = await this.users.findById(stored.userId);
    if (!user) throw new UnauthorizedException('Usuário não encontrado');
    await this.refreshTokens.revokeById(stored.id); // rotacao: revoga o anterior
    return this.issuer.issue(user);
  }
}

@Injectable()
export class LogoutUseCase {
  constructor(@Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository) {}
  async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    const stored = await this.refreshTokens.findByHash(hashToken(refreshToken));
    if (stored) await this.refreshTokens.revokeById(stored.id);
  }
}

@Injectable()
export class GetMeUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly issuer: TokenIssuer,
  ) {}
  async execute(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Usuário não encontrado');
    return this.issuer.publicUser(user);
  }
}
