/**
 * Verificacao real contra PostgreSQL (sem Docker): sobe um Postgres embutido
 * (devDependency embedded-postgres, fora do caminho de producao), roda
 * migration + seed (2x, idempotente), sobe a API compilada (dist/main.js) e
 * faz smoke HTTP. Uso: npm run build && npm run verify:embedded
 */
import { execFileSync, spawn, type ChildProcess } from 'child_process';
import { rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
// embedded-postgres e ESM-only: import dinamico fora da transformacao CJS.
const loadEmbeddedPostgres = (): Promise<any> =>
  Function('return import("embedded-postgres")')() as Promise<any>;

const PG_PORT = 55432;
const API_PORT = 3456;
const BASE = `http://localhost:${API_PORT}/api/v1`;
const env = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: String(API_PORT),
  DATABASE_URL: `postgres://balca:balca@localhost:${PG_PORT}/balca`,
  JWT_SECRET: 'verify-embedded-secret-0123456789',
  CORS_ORIGINS: 'http://localhost:3000',
  COOKIE_SECURE: 'false',
};

let failures = 0;
function check(label: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}
async function call(
  method: string, path: string, body?: unknown, cookie?: string,
): Promise<{ status: number; json: any; cookie: string }> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  return {
    status: res.status,
    json: await res.json().catch(() => ({})),
    cookie: setCookie.map((c) => c.split(';')[0]).join('; '),
  };
}

async function main(): Promise<void> {
  const databaseDir = join(tmpdir(), 'balca-embedded-pg');
  rmSync(databaseDir, { recursive: true, force: true });
  const { default: EmbeddedPostgres } = await loadEmbeddedPostgres();
  const pg = new EmbeddedPostgres({
    databaseDir, user: 'balca', password: 'balca', port: PG_PORT, persistent: false,
    // Necessario quando o processo roda como root (Postgres recusa root).
    createPostgresUser: process.getuid?.() === 0,
    // Ambientes sem locale en_US.UTF-8 (initdb falharia).
    initdbFlags: ['--lc-messages=C', '--locale=C', '--encoding=UTF8'],
    onLog: (m: string) => console.log(`[pg] ${m}`),
    onError: (m: unknown) => console.error(`[pg] ${String(m)}`),
  });
  let api: ChildProcess | undefined;
  try {
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('balca');
    console.log(`PostgreSQL embutido na porta ${PG_PORT}`);

    execFileSync('npm', ['run', 'migration:run'], { env, stdio: 'inherit' });
    execFileSync('npm', ['run', 'seed'], { env, stdio: 'inherit' });
    execFileSync('npm', ['run', 'seed'], { env, stdio: 'inherit' }); // idempotente
    check('migration + seed (2x)', true);

    api = spawn('node', ['dist/main.js'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    api.stdout?.on('data', (d) => process.stdout.write(`[api] ${d}`));
    api.stderr?.on('data', (d) => process.stderr.write(`[api] ${d}`));
    for (let i = 0; i < 60; i += 1) {
      try {
        const r = await fetch(`${BASE}/public/stores/pizzaria-modelo`);
        if (r.ok) break;
      } catch { /* ainda subindo */ }
      await new Promise((r) => setTimeout(r, 500));
    }

    const admin = await call('POST', '/auth/login', { email: 'admin@balca.app.br', password: 'BalcaDemo123!' });
    check('login admin', admin.status === 200 && admin.json.user?.role === 'admin', `status=${admin.status}`);
    const lojista = await call('POST', '/auth/login', { email: 'loja@pizzaria-modelo.balca.app.br', password: 'BalcaDemo123!' });
    check('login lojista', lojista.status === 200 && lojista.json.user?.storeSlug === 'pizzaria-modelo', `status=${lojista.status}`);
    const wrong = await call('POST', '/auth/login', { email: 'admin@balca.app.br', password: 'errada' });
    check('login errado generico 401', wrong.status === 401);

    const stores = await call('GET', '/admin/stores', undefined, admin.cookie);
    check('admin lista 3 lojas', stores.status === 200 && stores.json.length === 3,
      `status=${stores.status} total=${stores.json.length}`);
    const pet = (stores.json as any[]).find((s) => s.slug === 'pet-modelo');
    const isolation = await call('GET', `/stores/${pet.id}/products`, undefined, lojista.cookie);
    check('isolamento: lojista em outra loja = 403', isolation.status === 403, `status=${isolation.status}`);
    const adminAsLojista = await call('GET', '/admin/stores', undefined, lojista.cookie);
    check('lojista em /admin = 403', adminAsLojista.status === 403);

    for (const slug of ['pizzaria-modelo', 'hortifruti-modelo', 'pet-modelo']) {
      const view = await call('GET', `/public/stores/${slug}`);
      check(`vitrine ${slug}`, view.status === 200 && view.json.products.length > 0 && !('email' in view.json),
        `produtos=${view.json.products?.length} ordersEnabled=${view.json.ordersEnabled}`);
    }

    const petView = await call('GET', '/public/stores/pet-modelo');
    const presenca = await call('POST', '/public/stores/pet-modelo/orders', {
      customerName: 'Maria', fulfillment: 'retirada', payment: 'Pix',
      items: [{ productId: petView.json.products[0].id, quantity: 1 }],
    });
    check('pedido Presença = 403', presenca.status === 403, `status=${presenca.status}`);

    const pizzaView = await call('GET', '/public/stores/pizzaria-modelo');
    const calabresa = pizzaView.json.products.find((p: any) => p.name === 'Pizza Calabresa');
    const order = await call('POST', '/public/stores/pizzaria-modelo/orders', {
      customerName: 'Maria', customerPhone: '5516999999999', fulfillment: 'entrega',
      address: 'Rua A, 1', payment: 'Pix',
      items: [{ productId: calabresa.id, quantity: 1, addonIds: [calabresa.addons[0].id] }],
    });
    check('pedido Catálogo 201 recalculado (58.90 + 6.00 = 64.90)',
      order.status === 201 && order.json.subtotal === 58.9
      && order.json.deliveryFee === 6 && order.json.total === 64.9,
      `status=${order.status} total=${order.json.total}`);

    const refreshed = await call('POST', '/auth/refresh', undefined, lojista.cookie);
    check('refresh rotativo', refreshed.status === 200);
    const reuse = await call('POST', '/auth/refresh', undefined, lojista.cookie);
    check('reuso do refresh antigo = 401', reuse.status === 401);
  } finally {
    api?.kill('SIGTERM');
    await pg.stop().catch(() => undefined);
    rmSync(databaseDir, { recursive: true, force: true });
  }
  if (failures) { console.error(`${failures} verificacao(oes) falharam`); process.exit(1); }
  console.log('Smoke contra PostgreSQL real: tudo OK');
}

main().catch((err) => { console.error(err); process.exit(1); });
