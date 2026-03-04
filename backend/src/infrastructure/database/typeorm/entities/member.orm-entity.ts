import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, JoinColumn, Index, Generated,
} from 'typeorm';
import { TenantOrmEntity } from './tenant.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity('members')
export class MemberOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserOrmEntity;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => TenantOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantOrmEntity;

  @Column({ name: 'member_number', nullable: true, length: 20 })
  memberNumber: string;

  @Column({ name: 'date_of_birth', nullable: true, type: 'date' })
  dateOfBirth: Date;

  @Column({ name: 'emergency_contact', nullable: true, type: 'jsonb' })
  emergencyContact: Record<string, string>;

  @Column({ name: 'health_notes', nullable: true, type: 'text' })
  healthNotes: string;

  @Column({ name: 'rfid_tag', nullable: true, length: 50 })
  rfidTag: string;

  @Index({ unique: true })
  @Column({ name: 'qr_identifier', type: 'uuid', default: () => 'gen_random_uuid()' })
  qrIdentifier: string;

  @Column({ name: 'photo_url', nullable: true })
  photoUrl: string;

  @Column({ name: 'joined_at', type: 'date', default: () => 'CURRENT_DATE' })
  joinedAt: Date;

  @Column({ nullable: true, type: 'text' })
  notes: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
