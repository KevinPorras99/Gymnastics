import { PaymentEntity } from '../entities/payment.entity';

export interface FindPaymentsOptions {
  tenantId: string;
  memberId?: string;
  subscriptionId?: string;
  page?: number;
  limit?: number;
}

export interface RevenueStats {
  totalCents: number;
  count: number;
  month: string;
}

export abstract class PaymentRepository {
  abstract findById(id: string): Promise<PaymentEntity | null>;
  abstract findByStripePaymentIntent(intentId: string): Promise<PaymentEntity | null>;
  abstract findAll(options: FindPaymentsOptions): Promise<{ items: PaymentEntity[]; total: number }>;
  abstract getMonthlyRevenue(tenantId: string, months: number): Promise<RevenueStats[]>;
  abstract save(payment: PaymentEntity): Promise<PaymentEntity>;
  abstract update(payment: PaymentEntity): Promise<PaymentEntity>;
}
