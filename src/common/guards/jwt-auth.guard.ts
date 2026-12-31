import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { jwtSecret } from '../../config/env.validation';
import type { AuthenticatedUser } from '../../modules/auth/domain/authenticated-user';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const bearer = typeof req.headers?.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.slice(7) : undefined;
    const token = req.cookies?.access_token ?? bearer;
    if (!token) throw new UnauthorizedException('Nao autenticado');
    try {
      const payload = jwt.verify(token, jwtSecret()) as jwt.JwtPayload;
      req.user = {
        id: String(payload.sub), email: String(payload.email),
        role: payload.role, storeId: (payload.storeId as string | null) ?? null,
      } satisfies AuthenticatedUser;
      return true;
    } catch {
      throw new UnauthorizedException('Token invalido ou expirado');
    }
  }
}
