import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';

@Entity('plans')
export class PlanOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => TenantOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantOrmEntity;

  @Column({ length: 100 })
  name: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ name: 'price_cents' })
  priceCents: number;

  @Column({ default: 'USD', length: 3 })
  currency: string;

  @Column({ name: 'billing_period', length: 20 })
  billingPeriod: string;

  @Column({ type: 'jsonb', default: '[]' })
  features: string[];

  @Column({ name: 'max_classes', nullable: true })
  maxClasses: number;

  @Column({ name: 'allows_guest', default: false })
  allowsGuest: boolean;

  @Column({ name: 'stripe_price_id', nullable: true, length: 100 })
  stripePriceId: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'display_order', default: 0 })
  displayOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
