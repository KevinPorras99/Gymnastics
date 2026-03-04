export type BillingPeriod = 'monthly' | 'quarterly' | 'annual' | 'one_time';

export class PlanEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public name: string,
    public description: string | null,
    public priceCents: number,
    public currency: string,
    public billingPeriod: BillingPeriod,
    public features: string[],
    public maxClasses: number | null,
    public allowsGuest: boolean,
    public stripePriceId: string | null,
    public isActive: boolean,
    public displayOrder: number,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}

  get priceInDollars(): number {
    return this.priceCents / 100;
  }

  /** Calculate the end date when a subscription starts today */
  calculateEndDate(startDate: Date): Date {
    const end = new Date(startDate);
    switch (this.billingPeriod) {
      case 'monthly':
        end.setMonth(end.getMonth() + 1);
        break;
      case 'quarterly':
        end.setMonth(end.getMonth() + 3);
        break;
      case 'annual':
        end.setFullYear(end.getFullYear() + 1);
        break;
      case 'one_time':
        end.setFullYear(end.getFullYear() + 100); // effectively lifetime
        break;
    }
    return end;
  }
}
