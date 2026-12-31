/** Papel identificado no login unico (sem tabs): admin L&E ou lojista. */
export type UserRole = 'admin' | 'lojista';

export interface User {
  id: string; email: string; name: string; role: UserRole;
  /** Loja do lojista; null para admin. Lojista nunca troca de loja. */
  storeId: string | null; passwordHash: string;
  createdAt: Date; updatedAt: Date;
}
export interface CreateUserInput {
  email: string; name: string; role: UserRole; storeId: string | null; passwordHash: string;
}
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
}
