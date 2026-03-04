import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';
import { MemberOrmEntity } from './member.orm-entity';

@Entity('access_logs')
export class AccessLogOrmEntity {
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

  @Column({ name: 'door_id', default: 'main', length: 50 })
  doorId: string;

  @Column({ name: 'access_type', default: 'entry', length: 20 })
  accessType: string;

  @Column({ default: 'qr', length: 20 })
  method: string;

  @Column()
  granted: boolean;

  @Column({ name: 'denial_reason', nullable: true, length: 100 })
  denialReason: string;

  @Column({ name: 'qr_token_jti', nullable: true, type: 'uuid' })
  qrTokenJti: string;

  @Index()
  @Column({ name: 'accessed_at', type: 'timestamptz', default: () => 'NOW()' })
  accessedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
