import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { Fulfillment, OrderItemAddon, Payment } from '../domain/order';

@Entity('orders')
export class OrderEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column({ type: 'uuid' }) storeId!: string;
  @Column({ type: 'varchar', length: 255 }) customerName!: string;
  @Column({ type: 'varchar', length: 32, nullable: true }) customerPhone!: string | null;
  @Column({ type: 'varchar', length: 16 }) fulfillment!: Fulfillment;
  @Column({ type: 'text', nullable: true }) address!: string | null;
  @Column({ type: 'varchar', length: 32 }) payment!: Payment;
  @Column({ type: 'int', nullable: true }) changeForCents!: number | null;
  @Column({ type: 'int' }) subtotalCents!: number;
  @Column({ type: 'int' }) deliveryFeeCents!: number;
  @Column({ type: 'int' }) totalCents!: number;
  @Column({ type: 'varchar', length: 32, default: 'pending' }) status!: string;
  @OneToMany(() => OrderItemEntity, (i) => i.order, { cascade: true })
  items!: OrderItemEntity[];
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

@Entity('order_items')
export class OrderItemEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column({ type: 'uuid' }) orderId!: string;
  @Column({ type: 'uuid' }) productId!: string;
  @Column({ type: 'varchar', length: 255 }) productName!: string;
  @Column({ type: 'int' }) unitPriceCents!: number;
  @Column({ type: 'int' }) quantity!: number;
  @Column({ type: 'text', nullable: true }) note!: string | null;
  @Column({ type: 'jsonb', default: () => "'[]'" }) addons!: OrderItemAddon[];
  @Column({ type: 'int' }) lineTotalCents!: number;
  @ManyToOne(() => OrderEntity, (o) => o.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order?: OrderEntity;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}
