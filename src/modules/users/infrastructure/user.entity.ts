import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { UserRole } from '../domain/user';

@Entity('users')
export class UserEntity {
  @PrimaryColumn('uuid') id!: string;
  @Index({ unique: true }) @Column({ type: 'varchar', length: 255 }) email!: string;
  @Column({ type: 'varchar', length: 255 }) name!: string;
  @Column({ type: 'varchar', length: 16 }) role!: UserRole;
  @Column({ type: 'uuid', nullable: true }) storeId!: string | null;
  @Column({ type: 'varchar', length: 255 }) passwordHash!: string;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}
