import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Schema inicial do Balca (producao). synchronize=false: so migrations. */
export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "stores" (
        "id" uuid NOT NULL,
        "slug" varchar(120) NOT NULL,
        "name" varchar(255) NOT NULL,
        "segment" varchar(120) NOT NULL,
        "tagline" varchar(500) NOT NULL DEFAULT '',
        "ownerName" varchar(255) NOT NULL,
        "email" varchar(255) NOT NULL,
        "whatsapp" varchar(32) NOT NULL,
        "plan" varchar(32) NOT NULL,
        "status" varchar(16) NOT NULL DEFAULT 'ativa',
        "open" boolean NOT NULL DEFAULT true,
        "color" varchar(16) NOT NULL DEFAULT '#12824e',
        "cover" varchar(1000) NOT NULL DEFAULT '',
        "address" varchar(500) NOT NULL DEFAULT '',
        "hours" varchar(255) NOT NULL DEFAULT '',
        "promo" varchar(500) NOT NULL DEFAULT '',
        "deliveryFeeCents" integer NOT NULL DEFAULT 0,
        "deliveryTime" varchar(120) NOT NULL DEFAULT '',
        "minOrderCents" integer NOT NULL DEFAULT 0,
        "freeDeliveryAboveCents" integer,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_stores" PRIMARY KEY ("id")
      );
      CREATE UNIQUE INDEX "UQ_stores_slug" ON "stores" ("slug");
      CREATE UNIQUE INDEX "UQ_stores_email" ON "stores" ("email");

      CREATE TABLE "users" (
        "id" uuid NOT NULL,
        "email" varchar(255) NOT NULL,
        "name" varchar(255) NOT NULL,
        "role" varchar(16) NOT NULL,
        "storeId" uuid,
        "passwordHash" varchar(255) NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_store" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE SET NULL
      );
      CREATE UNIQUE INDEX "UQ_users_email" ON "users" ("email");

      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL,
        "userId" uuid NOT NULL,
        "tokenHash" varchar(64) NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revokedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_refresh_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_refresh_tokens_user" ON "refresh_tokens" ("userId");
      CREATE UNIQUE INDEX "UQ_refresh_tokens_hash" ON "refresh_tokens" ("tokenHash");

      CREATE TABLE "categories" (
        "id" uuid NOT NULL,
        "storeId" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "position" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_categories" PRIMARY KEY ("id"),
        CONSTRAINT "FK_categories_store" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_categories_store" ON "categories" ("storeId");

      CREATE TABLE "products" (
        "id" uuid NOT NULL,
        "storeId" uuid NOT NULL,
        "categoryId" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "priceCents" integer NOT NULL,
        "oldPriceCents" integer,
        "image" varchar(1000) NOT NULL DEFAULT '',
        "tag" varchar(120),
        "active" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_products" PRIMARY KEY ("id"),
        CONSTRAINT "FK_products_store" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_products_category" FOREIGN KEY ("categoryId") REFERENCES "categories"("id")
      );
      CREATE INDEX "IDX_products_store" ON "products" ("storeId");
      CREATE INDEX "IDX_products_category" ON "products" ("categoryId");

      CREATE TABLE "product_addons" (
        "id" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "priceCents" integer NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_product_addons" PRIMARY KEY ("id"),
        CONSTRAINT "FK_product_addons_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_product_addons_product" ON "product_addons" ("productId");

      CREATE TABLE "orders" (
        "id" uuid NOT NULL,
        "storeId" uuid NOT NULL,
        "customerName" varchar(255) NOT NULL,
        "customerPhone" varchar(32),
        "fulfillment" varchar(16) NOT NULL,
        "address" text,
        "payment" varchar(32) NOT NULL,
        "changeForCents" integer,
        "subtotalCents" integer NOT NULL,
        "deliveryFeeCents" integer NOT NULL,
        "totalCents" integer NOT NULL,
        "status" varchar(32) NOT NULL DEFAULT 'pending',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_orders" PRIMARY KEY ("id"),
        CONSTRAINT "FK_orders_store" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_orders_store" ON "orders" ("storeId");

      CREATE TABLE "order_items" (
        "id" uuid NOT NULL,
        "orderId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "productName" varchar(255) NOT NULL,
        "unitPriceCents" integer NOT NULL,
        "quantity" integer NOT NULL,
        "note" text,
        "addons" jsonb NOT NULL DEFAULT '[]',
        "lineTotalCents" integer NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_order_items" PRIMARY KEY ("id"),
        CONSTRAINT "FK_order_items_order" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE
      );
      CREATE INDEX "IDX_order_items_order" ON "order_items" ("orderId");
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "order_items";
      DROP TABLE IF EXISTS "orders";
      DROP TABLE IF EXISTS "product_addons";
      DROP TABLE IF EXISTS "products";
      DROP TABLE IF EXISTS "categories";
      DROP TABLE IF EXISTS "refresh_tokens";
      DROP TABLE IF EXISTS "users";
      DROP TABLE IF EXISTS "stores";
    `);
  }
}
