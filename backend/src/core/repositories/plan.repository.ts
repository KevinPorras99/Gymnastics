import { PlanEntity } from '../entities/plan.entity';

export abstract class PlanRepository {
  abstract findById(id: string): Promise<PlanEntity | null>;
  abstract findByTenant(tenantId: string, activeOnly?: boolean): Promise<PlanEntity[]>;
  abstract findByStripePrice(stripePriceId: string): Promise<PlanEntity | null>;
  abstract save(plan: PlanEntity): Promise<PlanEntity>;
  abstract update(plan: PlanEntity): Promise<PlanEntity>;
  abstract delete(id: string): Promise<void>;
}
