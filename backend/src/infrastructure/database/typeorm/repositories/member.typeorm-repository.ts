import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MemberRepository, FindMembersOptions, MemberWithUser } from '../../../../core/repositories/member.repository';
import { MemberEntity, EmergencyContact } from '../../../../core/entities/member.entity';
import { MemberOrmEntity } from '../entities/member.orm-entity';

@Injectable()
export class MemberTypeOrmRepository extends MemberRepository {
  constructor(
    @InjectRepository(MemberOrmEntity)
    private readonly repo: Repository<MemberOrmEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<MemberEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  async findByUserId(userId: string): Promise<MemberEntity | null> {
    const orm = await this.repo.findOne({ where: { userId } });
    return orm ? this.toDomain(orm) : null;
  }

  async findByQrIdentifier(qrIdentifier: string): Promise<MemberEntity | null> {
    const orm = await this.repo.findOne({ where: { qrIdentifier } });
    return orm ? this.toDomain(orm) : null;
  }

  async findAll(options: FindMembersOptions): Promise<{ items: MemberWithUser[]; total: number }> {
    const { tenantId, search, page = 1, limit = 20 } = options;
    const qb = this.repo
      .createQueryBuilder('m')
      .innerJoinAndSelect('m.user', 'u')
      .where('m.tenantId = :tenantId', { tenantId });
    if (search) {
      qb.andWhere(
        `(u.firstName || ' ' || u.lastName) ILIKE :search OR u.email ILIKE :search`,
        { search: `%${search}%` },
      );
    }
    qb.skip((page - 1) * limit).take(limit).orderBy('m.joinedAt', 'DESC');
    const [orms, total] = await qb.getManyAndCount();
    return {
      items: orms.map((orm) => ({
        ...this.toDomain(orm),
        firstName: orm.user.firstName,
        lastName: orm.user.lastName,
        email: orm.user.email,
        phone: orm.user.phone ?? null,
        isActive: orm.user.isActive,
      })),
      total,
    };
  }

  async save(member: MemberEntity): Promise<MemberEntity> {
    const saved = await this.repo.save(this.toOrm(member));
    return this.toDomain(saved);
  }

  async update(member: MemberEntity): Promise<MemberEntity> {
    const saved = await this.repo.save(this.toOrm(member));
    return this.toDomain(saved);
  }

  async countByTenant(tenantId: string): Promise<number> {
    return this.repo.count({ where: { tenantId } });
  }

  private toDomain(orm: MemberOrmEntity): MemberEntity {
    return new MemberEntity(
      orm.id,
      orm.userId,
      orm.tenantId,
      orm.memberNumber ?? null,
      orm.dateOfBirth ?? null,
      (orm.emergencyContact as EmergencyContact) ?? null,
      orm.healthNotes ?? null,
      orm.rfidTag ?? null,
      orm.qrIdentifier,
      orm.photoUrl ?? null,
      orm.joinedAt,
      orm.notes ?? null,
      orm.createdAt,
      orm.updatedAt,
    );
  }

  private toOrm(domain: MemberEntity): Partial<MemberOrmEntity> {
    return {
      id: domain.id,
      userId: domain.userId,
      tenantId: domain.tenantId,
      memberNumber: domain.memberNumber ?? undefined,
      dateOfBirth: domain.dateOfBirth ?? undefined,
      emergencyContact: domain.emergencyContact as Record<string, string>,
      healthNotes: domain.healthNotes ?? undefined,
      rfidTag: domain.rfidTag ?? undefined,
      qrIdentifier: domain.qrIdentifier,
      photoUrl: domain.photoUrl ?? undefined,
      joinedAt: domain.joinedAt,
      notes: domain.notes ?? undefined,
    };
  }
}
