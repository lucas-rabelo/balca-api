import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Regra de /stores/:storeId/*: admin acessa qualquer loja; lojista so a propria
 * (storeId do token). Caso contrario 403, sem vazar dados de outra loja.
 * Deve rodar depois do JwtAuthGuard (sem sessao = 401).
 */
@Injectable()
export class StoreAccessGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new ForbiddenException('Sem permissão');
    if (user.role === 'admin') return true;
    if (user.role === 'lojista' && user.storeId && user.storeId === req.params?.storeId) return true;
    throw new ForbiddenException('Sem permissão para esta loja');
  }
}
