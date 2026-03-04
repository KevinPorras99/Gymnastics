import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';
import { MemberOrmEntity } from './member.orm-entity';
import { PlanOrmEntity } from './plan.orm-entity';

@Entity('subscriptions')
export class SubscriptionOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => TenantOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantOrmEntity;

  @Index()
  @Column({ name: 'member_id' })
  memberId: string;

  @ManyToOne(() => MemberOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: MemberOrmEntity;

  @Column({ name: 'plan_id' })
  planId: string;

  @ManyToOne(() => PlanOrmEntity)
  @JoinColumn({ name: 'plan_id' })
  plan: PlanOrmEntity;

  @Index()
  @Column({ default: 'active', length: 20 })
  status: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'date' })
  endDate: Date;

  @Column({ name: 'stripe_subscription_id', nullable: true, length: 100 })
  stripeSubscriptionId: string;

  @Column({ name: 'stripe_customer_id', nullable: true, length: 100 })
  stripeCustomerId: string;

  @Column({ name: 'cancelled_at', nullable: true, type: 'timestamptz' })
  cancelledAt: Date;

  @Column({ name: 'cancellation_reason', nullable: true, type: 'text' })
  cancellationReason: string;

  @Column({ name: 'paused_at', nullable: true, type: 'timestamptz' })
  pausedAt: Date;

  @Column({ name: 'pause_until', nullable: true, type: 'date' })
  pauseUntil: Date;

  @Column({ name: 'auto_renew', default: true })
  autoRenew: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
