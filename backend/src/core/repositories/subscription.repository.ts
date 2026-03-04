import { SubscriptionEntity, SubscriptionStatus } from '../entities/subscription.entity';

export interface FindSubscriptionsOptions {
  tenantId: string;
  memberId?: string;
  status?: SubscriptionStatus;
  page?: number;
  limit?: number;
}

export abstract class SubscriptionRepository {
  abstract findById(id: string): Promise<SubscriptionEntity | null>;
  abstract findActiveByMember(memberId: string): Promise<SubscriptionEntity | null>;
  abstract findByStripeSubscriptionId(stripeSubId: string): Promise<SubscriptionEntity | null>;
  abstract findAll(options: FindSubscriptionsOptions): Promise<{ items: SubscriptionEntity[]; total: number }>;
  /** Find subscriptions expiring within the next N days */
  abstract findExpiringSoon(tenantId: string, daysAhead: number): Promise<SubscriptionEntity[]>;
  abstract save(subscription: SubscriptionEntity): Promise<SubscriptionEntity>;
  abstract update(subscription: SubscriptionEntity): Promise<SubscriptionEntity>;
  abstract countByStatus(tenantId: string, status: SubscriptionStatus): Promise<number>;
}
