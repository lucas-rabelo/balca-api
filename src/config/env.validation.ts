import { plainToInstance } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min, MinLength, validateSync } from 'class-validator';

export class Env {
  @IsOptional() @IsString() NODE_ENV?: string;
  @IsOptional() @IsInt() @Min(1) PORT?: number;
  @IsOptional() @IsString() DATABASE_URL?: string;
  @IsOptional() @IsString() DB_HOST?: string;
  @IsOptional() @IsInt() @Min(1) DB_PORT?: number;
  @IsOptional() @IsString() DB_USERNAME?: string;
  @IsOptional() @IsString() DB_PASSWORD?: string;
  @IsOptional() @IsString() DB_NAME?: string;
  @IsString() @MinLength(16) JWT_SECRET!: string;
  @IsOptional() @IsInt() @Min(60) JWT_ACCESS_TTL_SECONDS?: number;
  @IsOptional() @IsInt() @Min(3600) JWT_REFRESH_TTL_SECONDS?: number;
  @IsOptional() @IsString() CORS_ORIGINS?: string;
  @IsOptional() @IsString() COOKIE_SECURE?: string;
}

/** Valida env na subida e falha rapido. Em teste usa segredo efemero se ausente. */
export function validateEnv(raw: Record<string, unknown> = process.env): Env {
  const input = { ...raw };
  if (input.NODE_ENV === 'test' && !input.JWT_SECRET) {
    input.JWT_SECRET = 'test-only-secret-at-least-16-chars';
  }
  for (const k of ['PORT', 'DB_PORT', 'JWT_ACCESS_TTL_SECONDS', 'JWT_REFRESH_TTL_SECONDS']) {
    if (typeof input[k] === 'string' && input[k] !== '') input[k] = Number(input[k]);
  }
  const env = plainToInstance(Env, input, { enableImplicitConversion: false });
  const errors = validateSync(env, { whitelist: true });
  if (errors.length) {
    throw new Error(`Variaveis de ambiente invalidas: ${errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; ')}`);
  }
  if (env.NODE_ENV !== 'test' && !env.DATABASE_URL && !env.DB_HOST) {
    throw new Error('Defina DATABASE_URL ou DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_NAME');
  }
  return env;
}

export const jwtSecret = (): string => validateEnv().JWT_SECRET;
export const accessTtlSeconds = (): number => Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900);
export const refreshTtlSeconds = (): number => Number(process.env.JWT_REFRESH_TTL_SECONDS ?? 604800);
export const isProd = (): boolean => process.env.NODE_ENV === 'production';
export const cookieSecure = (): boolean => process.env.COOKIE_SECURE === 'true' || isProd();
