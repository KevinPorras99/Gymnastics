export type BillingPeriod = 'monthly' | 'quarterly' | 'annual' | 'one_time';

export interface Plan {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  priceCents: number;
  currency: string;
  billingPeriod: BillingPeriod;
  features: string[];
  maxClasses?: number;
  allowsGuest: boolean;
  stripePriceId?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}
