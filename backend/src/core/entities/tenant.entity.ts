/**
 * Domain entity — pure TypeScript, no ORM decorators.
 * Enforces invariants and business rules at the domain level.
 */
export class TenantEntity {
  constructor(
    public readonly id: string,
    public slug: string,
    public name: string,
    public email: string,
    public subscriptionPlan: 'starter' | 'pro',
    public isActive: boolean,
    public maxMembers: number,
    public stripeAccountId: string | null,
    public stripeOnboarded: boolean,
    public createdAt: Date,
    public updatedAt: Date,
  ) {}

  get isOnboarded(): boolean {
    return this.stripeOnboarded && !!this.stripeAccountId;
  }

  canAddMember(currentMemberCount: number): boolean {
    if (this.subscriptionPlan === 'pro') return true;
    return currentMemberCount < this.maxMembers;
  }

  suspend(): void {
    this.isActive = false;
  }

  activate(): void {
    this.isActive = true;
  }
}
