export type PaymentStatus = 'succeeded' | 'failed' | 'pending' | 'refunded';
export type PaymentMethod = 'card' | 'cash' | 'transfer';

export class PaymentEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public readonly memberId: string | null,
    public readonly subscriptionId: string | null,
    public stripePaymentIntent: string | null,
    public stripeChargeId: string | null,
    public readonly amountCents: number,
    public readonly currency: string,
    public platformFeeCents: number,
    public status: PaymentStatus,
    public paymentMethod: PaymentMethod,
    public description: string | null,
    public metadata: Record<string, unknown>,
    public paidAt: Date | null,
    public readonly createdAt: Date,
  ) {}

  get amountInDollars(): number {
    return this.amountCents / 100;
  }

  markSucceeded(chargeId: string): void {
    this.status = 'succeeded';
    this.stripeChargeId = chargeId;
    this.paidAt = new Date();
  }

  markFailed(): void {
    this.status = 'failed';
  }

  refund(): void {
    this.status = 'refunded';
  }
}
