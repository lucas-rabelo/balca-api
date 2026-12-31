import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoresModule } from '../stores/stores.module';
import { UsersModule } from '../users/users.module';
import { GetMeUseCase, LoginUseCase, LogoutUseCase, RefreshUseCase, TokenIssuer } from './application/auth.use-cases';
import { REFRESH_TOKEN_REPOSITORY } from './domain/refresh-token';
import { InMemoryRefreshTokenRepository } from './infrastructure/in-memory-refresh-token.repository';
import { RefreshTokenEntity } from './infrastructure/refresh-token.entity';
import { TypeOrmRefreshTokenRepository } from './infrastructure/typeorm-refresh-token.repository';
import { AuthController } from './presentation/auth.controller';

const isTest = process.env.NODE_ENV === 'test';
@Module({
  imports: [...(isTest ? [] : [TypeOrmModule.forFeature([RefreshTokenEntity])]), UsersModule, StoresModule],
  controllers: [AuthController],
  providers: [
    { provide: REFRESH_TOKEN_REPOSITORY, useClass: isTest ? InMemoryRefreshTokenRepository : TypeOrmRefreshTokenRepository },
    TokenIssuer, LoginUseCase, RefreshUseCase, LogoutUseCase, GetMeUseCase,
  ],
})
export class AuthModule {}
