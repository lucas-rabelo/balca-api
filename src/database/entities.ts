import { RefreshTokenEntity } from '../modules/auth/infrastructure/refresh-token.entity';
import { CategoryEntity, ProductAddonEntity, ProductEntity } from '../modules/catalog/infrastructure/catalog.entities';
import { OrderEntity, OrderItemEntity } from '../modules/orders/infrastructure/order.entities';
import { StoreEntity } from '../modules/stores/infrastructure/store.entity';
import { UserEntity } from '../modules/users/infrastructure/user.entity';

export const ALL_ENTITIES = [
  UserEntity, RefreshTokenEntity, StoreEntity, CategoryEntity,
  ProductEntity, ProductAddonEntity, OrderEntity, OrderItemEntity,
];
