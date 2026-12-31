import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request, Response } from 'express';
import { accessTtlSeconds, cookieSecure, refreshTtlSeconds } from '../../../config/env.validation';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { GetMeUseCase, LoginUseCase, LogoutUseCase, RefreshUseCase, type AuthTokens } from '../application/auth.use-cases';
import type { AuthenticatedUser } from '../domain/authenticated-user';

export class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(1) @MaxLength(200) password!: string;
}

function setAuthCookies(res: Response, tokens: AuthTokens): void {
  const base = { httpOnly: true, sameSite: 'lax' as const, secure: cookieSecure() };
  res.cookie('access_token', tokens.accessToken, { ...base, path: '/', maxAge: accessTtlSeconds() * 1000 });
  res.cookie('refresh_token', tokens.refreshToken, { ...base, path: '/api/v1/auth', maxAge: refreshTtlSeconds() * 1000 });
}
function clearAuthCookies(res: Response): void {
  const base = { httpOnly: true, sameSite: 'lax' as const, secure: cookieSecure() };
  res.clearCookie('access_token', { ...base, path: '/' });
  res.clearCookie('refresh_token', { ...base, path: '/api/v1/auth' });
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshUseCase: RefreshUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getMeUseCase: GetMeUseCase,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.loginUseCase.execute(dto.email, dto.password);
    setAuthCookies(res, tokens);
    return { user: tokens.user };
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.refreshUseCase.execute((req as any).cookies?.refresh_token);
    setAuthCookies(res, tokens);
    return { user: tokens.user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.logoutUseCase.execute((req as any).cookies?.refresh_token);
    clearAuthCookies(res);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: AuthenticatedUser) {
    return { user: await this.getMeUseCase.execute(user.id) };
  }
}
