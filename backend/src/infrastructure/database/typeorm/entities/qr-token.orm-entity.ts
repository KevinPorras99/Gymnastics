import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';
import { MemberOrmEntity } from './member.orm-entity';

@Entity('qr_tokens')
export class QrTokenOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => TenantOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantOrmEntity;

  @Column({ name: 'member_id' })
  memberId: string;

  @ManyToOne(() => MemberOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: MemberOrmEntity;

  @Index({ unique: true })
  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  jti: string;

  @Column({ default: false })
  used: boolean;

  @Column({ name: 'used_at', nullable: true, type: 'timestamptz' })
  usedAt: Date;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
