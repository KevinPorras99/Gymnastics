import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, Index,
} from 'typeorm';

@Entity('tenants')
export class TenantOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 63 })
  slug: string;

  @Column({ length: 255 })
  name: string;

  @Column({ name: 'logo_url', nullable: true })
  logoUrl: string;

  @Column({ name: 'primary_color', default: '#6366f1' })
  primaryColor: string;

  @Column({ nullable: true, type: 'text' })
  address: string;

  @Column({ nullable: true, length: 20 })
  phone: string;

  @Column({ nullable: true, length: 255 })
  email: string;

  @Column({ default: 'UTC', length: 50 })
  timezone: string;

  @Column({ name: 'stripe_account_id', nullable: true, length: 100 })
  stripeAccountId: string;

  @Column({ name: 'stripe_onboarded', default: false })
  stripeOnboarded: boolean;

  @Column({ name: 'subscription_plan', default: 'starter', length: 50 })
  subscriptionPlan: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'suspended_at', nullable: true, type: 'timestamptz' })
  suspendedAt: Date;

  @Column({ name: 'max_members', default: 100 })
  maxMembers: number;

  @Column({ type: 'jsonb', default: '{}' })
  settings: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
