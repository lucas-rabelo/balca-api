import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import { validateEnv } from './config/env.validation';

async function bootstrap(): Promise<void> {
  const env = validateEnv(); // falha rapido se env invalida
  const app = setupApp(await NestFactory.create(AppModule));
  const port = env.PORT ?? 3333;
  await app.listen(port);
  // Log sem segredos.
  console.log(`Balca API ouvindo em http://localhost:${port}/api/v1`);
}
bootstrap().catch((err) => { console.error(err); process.exit(1); });
