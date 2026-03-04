import { UserEntity, UserRole } from '../entities/user.entity';

export interface FindUsersOptions {
  tenantId: string;
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export abstract class UserRepository {
  abstract findById(id: string): Promise<UserEntity | null>;
  abstract findByEmail(tenantId: string, email: string): Promise<UserEntity | null>;
  abstract findAll(options: FindUsersOptions): Promise<{ items: UserEntity[]; total: number }>;
  abstract save(user: UserEntity): Promise<UserEntity>;
  abstract update(user: UserEntity): Promise<UserEntity>;
  abstract delete(id: string): Promise<void>;
}
