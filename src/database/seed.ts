import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { toCents } from '../common/money';
import { validateEnv } from '../config/env.validation';
import { CategoryEntity, ProductEntity } from '../modules/catalog/infrastructure/catalog.entities';
import { StoreEntity } from '../modules/stores/infrastructure/store.entity';
import { UserEntity } from '../modules/users/infrastructure/user.entity';
import dataSource from './data-source';
import { SEED_ADMIN, SEED_PASSWORD, SEED_STORES } from './seed-data';

/**
 * Seed idempotente (por slug/e-mail/nome): rodar de novo nao duplica nem
 * sobrescreve edicoes. Credenciais ficticias de ambiente local — ver README.
 * Nunca rode em producao com cliente real sem trocar as senhas.
 */
async function seed(): Promise<void> {
  validateEnv();
  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(UserEntity);
    const stores = dataSource.getRepository(StoreEntity);
    const categories = dataSource.getRepository(CategoryEntity);
    const products = dataSource.getRepository(ProductEntity);
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

    if (!(await users.findOne({ where: { email: SEED_ADMIN.email } }))) {
      await users.save(users.create({
        id: randomUUID(), email: SEED_ADMIN.email, name: SEED_ADMIN.name,
        role: 'admin', storeId: null, passwordHash,
      }));
      console.log(`admin criado: ${SEED_ADMIN.email}`);
    }

    for (const seedStore of SEED_STORES) {
      let store = await stores.findOne({ where: { slug: seedStore.slug } });
      if (!store) {
        const { categories: _c, products: _p, deliveryFee, minOrder, freeDeliveryAbove, ...rest } = seedStore;
        store = await stores.save(stores.create({
          id: randomUUID(), ...rest, status: 'ativa', open: true,
          deliveryFeeCents: toCents(deliveryFee), minOrderCents: toCents(minOrder),
          freeDeliveryAboveCents: toCents(freeDeliveryAbove),
        }));
        console.log(`loja criada: ${seedStore.slug} (${seedStore.plan})`);
      }
      if (!(await users.findOne({ where: { email: seedStore.email } }))) {
        await users.save(users.create({
          id: randomUUID(), email: seedStore.email, name: seedStore.ownerName,
          role: 'lojista', storeId: store.id, passwordHash,
        }));
        console.log(`lojista criado: ${seedStore.email}`);
      }
      const categoryIds = new Map<string, string>();
      for (const [position, name] of seedStore.categories.entries()) {
        let category = await categories.findOne({ where: { storeId: store.id, name } });
        if (!category) {
          category = await categories.save(categories.create({
            id: randomUUID(), storeId: store.id, name, position,
          }));
        }
        categoryIds.set(name, category.id);
      }
      for (const p of seedStore.products) {
        const exists = await products.findOne({ where: { storeId: store.id, name: p.name } });
        if (exists) continue;
        await products.save(products.create({
          id: randomUUID(), storeId: store.id, categoryId: categoryIds.get(p.category)!,
          name: p.name, description: p.description, priceCents: toCents(p.price),
          oldPriceCents: p.oldPrice !== undefined ? toCents(p.oldPrice) : null,
          image: p.image, tag: p.tag ?? null, active: true,
          addons: (p.addons ?? []).map((a) => ({
            id: randomUUID(), name: a.name, priceCents: toCents(a.price),
          })),
        } as ProductEntity));
      }
    }
    console.log('seed concluido (idempotente)');
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((err) => { console.error(err); process.exit(1); });
