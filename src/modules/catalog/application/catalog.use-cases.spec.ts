import { InMemoryStoreRepository } from '../../stores/infrastructure/store.repositories';
import { InMemoryCategoryRepository, InMemoryProductRepository } from '../infrastructure/catalog.repositories';
import { DeleteCategoryUseCase, GetPublicStoreUseCase } from './catalog.use-cases';

describe('Catalogo', () => {
  it('excluir categoria move produtos para Outros', async () => {
    const categories = new InMemoryCategoryRepository();
    const products = new InMemoryProductRepository();
    const cat = await categories.create({ storeId: 's1', name: 'Pizzas' });
    const p = await products.create({ storeId: 's1', categoryId: cat.id, name: 'Pizza', priceCents: 1000 });
    await new DeleteCategoryUseCase(categories, products).execute('s1', cat.id);
    const all = await categories.findAllByStore('s1');
    expect(all.map((c) => c.name)).toEqual(['Outros']);
    expect((await products.findByIdAndStore(p.id, 's1'))?.categoryId).toBe(all[0].id);
  });

  it('vitrine Presença: consulta sem pedido e sem dados internos', async () => {
    const stores = new InMemoryStoreRepository();
    const categories = new InMemoryCategoryRepository();
    const products = new InMemoryProductRepository();
    const store = await stores.create({
      slug: 'pet-modelo', name: 'Pet Modelo', segment: 'Pet shop', ownerName: 'Equipe',
      email: 'loja@pet-modelo.balca.app.br', whatsapp: '5516999999999', plan: 'Presença',
    });
    const cat = await categories.create({ storeId: store.id, name: 'Rações' });
    await products.create({ storeId: store.id, categoryId: cat.id, name: 'Ração', priceCents: 18990 });
    await products.create({ storeId: store.id, categoryId: cat.id, name: 'Oculto', priceCents: 100, active: false });
    const view = await new GetPublicStoreUseCase(stores, categories, products).execute('pet-modelo');
    expect(view.ordersEnabled).toBe(false);
    expect(view.products).toHaveLength(1);
    expect(view.products[0]).toMatchObject({ name: 'Ração', price: 189.9, categoryName: 'Rações' });
    expect(view).not.toHaveProperty('email');
    expect(view).not.toHaveProperty('ownerName');
  });
});
