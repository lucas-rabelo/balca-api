import type { UserRole } from '../../users/domain/user';
export interface AuthenticatedUser { id: string; email: string; role: UserRole; storeId: string | null; }
