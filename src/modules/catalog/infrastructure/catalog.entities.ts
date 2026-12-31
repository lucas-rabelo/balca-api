import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('categories')
export class CategoryEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column({ type: 'uuid' }) storeId!: string;
  @Column({ type: 'varchar', length: 255 }) name!: string;
  @Column({ type: 'int', default: 0 }) position!: number;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

@Entity('products')
export class ProductEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column({ type: 'uuid' }) storeId!: string;
  @Index() @Column({ type: 'uuid' }) categoryId!: string;
  @Column({ type: 'varchar', length: 255 }) name!: string;
  @Column({ type: 'text', default: '' }) description!: string;
  @Column({ type: 'int' }) priceCents!: number;
  @Column({ type: 'int', nullable: true }) oldPriceCents!: number | null;
  @Column({ type: 'varchar', length: 1000, default: '' }) image!: string;
  @Column({ type: 'varchar', length: 120, nullable: true }) tag!: string | null;
  @Column({ type: 'boolean', default: true }) active!: boolean;
  @OneToMany(() => ProductAddonEntity, (a) => a.product, { cascade: true, eager: true })
  addons!: ProductAddonEntity[];
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

@Entity('product_addons')
export class ProductAddonEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index() @Column({ type: 'uuid' }) productId!: string;
  @Column({ type: 'varchar', length: 255 }) name!: string;
  @Column({ type: 'int' }) priceCents!: number;
  @ManyToOne(() => ProductEntity, (p) => p.addons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product?: ProductEntity;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}
