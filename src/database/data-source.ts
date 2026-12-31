import 'dotenv/config';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { ALL_ENTITIES } from './entities';

export function dataSourceOptions(): DataSourceOptions {
  const base = {
    type: 'postgres' as const,
    entities: ALL_ENTITIES,
    migrations: ['./migrations/*.ts'],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development' ? ['error' as const] : false,
  };
  return {
    ...base,
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'balca',
    password: process.env.DB_PASSWORD ?? 'balca',
    database: process.env.DB_NAME ?? 'balca',
  };
}

const dataSource = new DataSource(dataSourceOptions());
export default dataSource;
