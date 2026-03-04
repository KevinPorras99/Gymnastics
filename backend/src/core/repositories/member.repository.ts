import { MemberEntity } from '../entities/member.entity';

export interface FindMembersOptions {
  tenantId: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface MemberWithUser extends MemberEntity {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
}

export abstract class MemberRepository {
  abstract findById(id: string): Promise<MemberEntity | null>;
  abstract findByUserId(userId: string): Promise<MemberEntity | null>;
  abstract findByQrIdentifier(qrIdentifier: string): Promise<MemberEntity | null>;
  abstract findAll(options: FindMembersOptions): Promise<{ items: MemberWithUser[]; total: number }>;
  abstract save(member: MemberEntity): Promise<MemberEntity>;
  abstract update(member: MemberEntity): Promise<MemberEntity>;
  abstract countByTenant(tenantId: string): Promise<number>;
}
