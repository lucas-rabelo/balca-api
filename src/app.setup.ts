import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

/** Setup compartilhado entre main e testes e2e. */
export function setupApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(cookieParser());
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',').map((o) => o.trim()).filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, forbidNonWhitelisted: true, transform: true,
  }));
  return app;
}
