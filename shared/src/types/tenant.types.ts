export type SubscriptionPlan = 'starter' | 'pro';

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string;
  primaryColor?: string;
  address?: string;
  phone?: string;
  email?: string;
  timezone: string;
  stripeAccountId?: string;
  stripeOnboarded: boolean;
  subscriptionPlan: SubscriptionPlan;
  isActive: boolean;
  maxMembers: number;
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
