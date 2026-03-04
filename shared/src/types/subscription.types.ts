export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'paused' | 'past_due';

export interface Subscription {
  id: string;
  tenantId: string;
  memberId: string;
  planId: string;
  status: SubscriptionStatus;
  startDate: Date;
  endDate: Date;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  cancelledAt?: Date;
  cancellationReason?: string;
  pausedAt?: Date;
  pauseUntil?: Date;
  autoRenew: boolean;
  createdAt: Date;
  updatedAt: Date;
}
