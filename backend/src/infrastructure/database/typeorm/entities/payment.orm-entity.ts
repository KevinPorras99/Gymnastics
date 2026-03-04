import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';
import { MemberOrmEntity } from './member.orm-entity';
import { SubscriptionOrmEntity } from './subscription.orm-entity';

@Entity('payments')
export class PaymentOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => TenantOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantOrmEntity;

  @Column({ name: 'member_id', nullable: true })
  memberId: string;

  @ManyToOne(() => MemberOrmEntity, { nullable: true })
  @JoinColumn({ name: 'member_id' })
  member: MemberOrmEntity;

  @Column({ name: 'subscription_id', nullable: true })
  subscriptionId: string;

  @ManyToOne(() => SubscriptionOrmEntity, { nullable: true })
  @JoinColumn({ name: 'subscription_id' })
  subscription: SubscriptionOrmEntity;

  @Column({ name: 'stripe_payment_intent', nullable: true, length: 100 })
  stripePaymentIntent: string;

  @Column({ name: 'stripe_charge_id', nullable: true, length: 100 })
  stripeChargeId: string;

  @Column({ name: 'amount_cents' })
  amountCents: number;

  @Column({ default: 'USD', length: 3 })
  currency: string;

  @Column({ name: 'platform_fee_cents', default: 0 })
  platformFeeCents: number;

  @Column({ length: 20 })
  status: string;

  @Column({ name: 'payment_method', default: 'card', length: 20 })
  paymentMethod: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ type: 'jsonb', default: '{}' })
  metadata: Record<string, unknown>;

  @Column({ name: 'paid_at', nullable: true, type: 'timestamptz' })
  paidAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
