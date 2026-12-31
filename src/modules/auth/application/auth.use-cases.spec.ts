import * as bcrypt from 'bcryptjs';
import { InMemoryStoreRepository } from '../../stores/infrastructure/store.repositories';
import { InMemoryUserRepository } from '../../users/infrastructure/user.repositories';
import { InMemoryRefreshTokenRepository } from '../infrastructure/in-memory-refresh-token.repository';
import { LoginUseCase, RefreshUseCase, TokenIssuer } from './auth.use-cases';

async function setup() {
  const users = new InMemoryUserRepository();
  const stores = new InMemoryStoreRepository();
  const refresh = new InMemoryRefreshTokenRepository();
  const store = await stores.create({
    slug: 'pizzaria-modelo', name: 'Pizzaria Modelo', segment: 'Pizzaria',
    ownerName: 'Equipe', email: 'loja@pizzaria-modelo.balca.app.br',
    whatsapp: '5516999999999', plan: 'Catálogo',
  });
  const hash = await bcrypt.hash('BalcaDemo123!', 4);
  await users.create({ email: 'admin@balca.app.br', name: 'Admin L&E', role: 'admin', storeId: null, passwordHash: hash });
  await users.create({ email: 'loja@pizzaria-modelo.balca.app.br', name: 'Equipe', role: 'lojista', storeId: store.id, passwordHash: hash });
  const issuer = new TokenIssuer(refresh, stores);
  return { users, stores, refresh, store, login: new LoginUseCase(users, issuer), issuer };
}

describe('LoginUseCase (login unico)', () => {
  it('admin entra sem loja', async () => {
    const { login } = await setup();
    const r = await login.execute('admin@balca.app.br', 'BalcaDemo123!');
    expect(r.user).toMatchObject({ role: 'admin', storeId: null, storeSlug: null });
    expect(r.accessToken).toBeTruthy();
    expect(JSON.stringify(r.user)).not.toContain('passwordHash');
  });
  it('lojista entra travado na propria loja', async () => {
    const { login, store } = await setup();
    const r = await login.execute('loja@pizzaria-modelo.balca.app.br', 'BalcaDemo123!');
    expect(r.user).toMatchObject({ role: 'lojista', storeId: store.id, storeSlug: 'pizzaria-modelo' });
  });
  it('e-mail inexistente e senha errada dao o mesmo erro generico', async () => {
    const { login } = await setup();
    const e1 = await login.execute('ninguem@balca.app.br', 'x').catch((e) => e);
    const e2 = await login.execute('admin@balca.app.br', 'errada').catch((e) => e);
    expect(e1.status).toBe(401);
    expect(e2.status).toBe(401);
    expect(e1.message).toBe(e2.message);
  });
  it('refresh rotaciona e revoga o anterior; reuso revoga a familia', async () => {
    const { login, users, refresh, issuer } = await setup();
    const first = await login.execute('admin@balca.app.br', 'BalcaDemo123!');
    const useCase = new RefreshUseCase(users, refresh, issuer);
    const second = await useCase.execute(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(useCase.execute(first.refreshToken)).rejects.toMatchObject({ status: 401 });
    await expect(useCase.execute(second.refreshToken)).rejects.toMatchObject({ status: 401 });
  });
});
