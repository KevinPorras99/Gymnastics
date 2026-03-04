export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'paused' | 'past_due';

export class SubscriptionEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public readonly memberId: string,
    public readonly planId: string,
    public status: SubscriptionStatus,
    public startDate: Date,
    public endDate: Date,
    public stripeSubscriptionId: string | null,
    public stripeCustomerId: string | null,
    public cancelledAt: Date | null,
    public cancellationReason: string | null,
    public pausedAt: Date | null,
    public pauseUntil: Date | null,
    public autoRenew: boolean,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}

  get isActive(): boolean {
    return this.status === 'active' && new Date() <= this.endDate;
  }

  get daysUntilExpiry(): number {
    const now = new Date();
    const diff = this.endDate.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  get isExpiringSoon(): boolean {
    return this.isActive && this.daysUntilExpiry <= 7;
  }

  cancel(reason?: string): void {
    this.status = 'cancelled';
    this.cancelledAt = new Date();
    this.cancellationReason = reason ?? null;
    this.autoRenew = false;
  }

  expire(): void {
    this.status = 'expired';
  }

  pause(until: Date): void {
    this.status = 'paused';
    this.pausedAt = new Date();
    this.pauseUntil = until;
  }

  resume(): void {
    this.status = 'active';
    this.pausedAt = null;
    this.pauseUntil = null;
  }
}
