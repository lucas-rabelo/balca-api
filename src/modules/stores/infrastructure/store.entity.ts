import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { PlanName, StoreStatus } from '../domain/store';

@Entity('stores')
export class StoreEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index({ unique: true }) @Column({ type: 'varchar', length: 120 }) slug!: string;
  @Column({ type: 'varchar', length: 255 }) name!: string;
  @Column({ type: 'varchar', length: 120 }) segment!: string;
  @Column({ type: 'varchar', length: 500, default: '' }) tagline!: string;
  @Column({ type: 'varchar', length: 255 }) ownerName!: string;
  @Index({ unique: true }) @Column({ type: 'varchar', length: 255 }) email!: string;
  @Column({ type: 'varchar', length: 32 }) whatsapp!: string;
  @Column({ type: 'varchar', length: 32 }) plan!: PlanName;
  @Column({ type: 'varchar', length: 16, default: 'ativa' }) status!: StoreStatus;
  @Column({ type: 'boolean', default: true }) open!: boolean;
  @Column({ type: 'varchar', length: 16, default: '#12824e' }) color!: string;
  @Column({ type: 'varchar', length: 1000, default: '' }) cover!: string;
  @Column({ type: 'varchar', length: 500, default: '' }) address!: string;
  @Column({ type: 'varchar', length: 255, default: '' }) hours!: string;
  @Column({ type: 'varchar', length: 500, default: '' }) promo!: string;
  @Column({ type: 'int', default: 0 }) deliveryFeeCents!: number;
  @Column({ type: 'varchar', length: 120, default: '' }) deliveryTime!: string;
  @Column({ type: 'int', default: 0 }) minOrderCents!: number;
  @Column({ type: 'int', nullable: true }) freeDeliveryAboveCents!: number | null;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}
