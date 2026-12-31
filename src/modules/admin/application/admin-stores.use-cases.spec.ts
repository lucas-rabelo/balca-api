import { InMemoryCategoryRepository, InMemoryProductRepository } from '../../catalog/infrastructure/catalog.repositories';
import { UpdateMyStoreUseCase } from '../../stores/application/store.use-cases';
import { InMemoryStoreRepository } from '../../stores/infrastructure/store.repositories';
import { InMemoryUserRepository } from '../../users/infrastructure/user.repositories';
import { CreateAdminStoreUseCase } from './admin-stores.use-cases';

function setup() {
  const stores = new InMemoryStoreRepository();
  const users = new InMemoryUserRepository();
  const categories = new InMemoryCategoryRepository();
  const products = new InMemoryProductRepository();
  return {
    stores, users, categories, products,
    create: new CreateAdminStoreUseCase(stores, users, categories, products),
  };
}
const input = {
  name: 'Padaria do Zé', ownerName: 'Zé', email: 'ze@padaria.com.br',
  password: 'senha-forte-123', whatsapp: '5516999999999', segment: 'Padaria', plan: 'Catálogo' as const,
};

describe('CreateAdminStoreUseCase', () => {
  it('cria loja + lojista com hash + categorias do segmento, slug do nome', async () => {
    const { create, users, categories } = setup();
    const store = await create.execute(input);
    expect(store.slug).toBe('padaria-do-ze');
    expect(store.plan).toBe('Catálogo');
    expect(store.productCount).toBe(0);
    const owner = await users.findByEmail('ze@padaria.com.br');
    expect(owner?.role).toBe('lojista');
    expect(owner?.storeId).toBe(store.id);
    expect(owner?.passwordHash).not.toContain('senha-forte');
    const cats = await categories.findAllByStore(store.id);
    expect(cats.map((c) => c.name)).toEqual(['Pães', 'Bolos e doces', 'Salgados', 'Bebidas']);
  });
  it('e-mail duplicado = 409; slug gerado ganha sufixo', async () => {
    const { create } = setup();
    await create.execute(input);
    await expect(create.execute(input)).rejects.toMatchObject({ status: 409 });
    const second = await create.execute({ ...input, email: 'outro@padaria.com.br' });
    expect(second.slug).toBe('padaria-do-ze-2');
  });
  it('lojista nao altera plan/status/slug/email (ignorados)', async () => {
    const { create, stores, products } = setup();
    const store = await create.execute(input);
    const updateMy = new UpdateMyStoreUseCase(stores, products);
    const updated = await updateMy.execute(
      { id: 'u1', email: input.email, role: 'lojista', storeId: store.id },
      { name: 'Padaria Nova', plan: 'Presença', status: 'pausada', slug: 'hackeado', email: 'x@x.com.br' },
    );
    expect(updated.name).toBe('Padaria Nova');
    expect(updated.plan).toBe('Catálogo');
    expect(updated.status).toBe('ativa');
    expect(updated.slug).toBe('padaria-do-ze');
    expect(updated.email).toBe(input.email);
  });
});
