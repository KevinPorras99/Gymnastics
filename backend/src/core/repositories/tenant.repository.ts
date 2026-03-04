import { TenantEntity } from '../entities/tenant.entity';

export interface FindTenantsOptions {
  isActive?: boolean;
  subscriptionPlan?: string;
  page?: number;
  limit?: number;
}

export abstract class TenantRepository {
  abstract findById(id: string): Promise<TenantEntity | null>;
  abstract findBySlug(slug: string): Promise<TenantEntity | null>;
  abstract findAll(options?: FindTenantsOptions): Promise<{ items: TenantEntity[]; total: number }>;
  abstract save(tenant: TenantEntity): Promise<TenantEntity>;
  abstract update(tenant: TenantEntity): Promise<TenantEntity>;
  abstract countMembers(tenantId: string): Promise<number>;
}
