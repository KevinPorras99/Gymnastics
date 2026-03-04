import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRepository, FindUsersOptions } from '../../../../core/repositories/user.repository';
import { UserEntity, UserRole } from '../../../../core/entities/user.entity';
import { UserOrmEntity } from '../entities/user.orm-entity';

@Injectable()
export class UserTypeOrmRepository extends UserRepository {
  constructor(
    @InjectRepository(UserOrmEntity)
    private readonly repo: Repository<UserOrmEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<UserEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  async findByEmail(tenantId: string, email: string): Promise<UserEntity | null> {
    const orm = await this.repo.findOne({ where: { tenantId, email } });
    return orm ? this.toDomain(orm) : null;
  }

  async findAll(options: FindUsersOptions): Promise<{ items: UserEntity[]; total: number }> {
    const { tenantId, role, isActive, search, page = 1, limit = 20 } = options;
    const qb = this.repo.createQueryBuilder('u').where('u.tenantId = :tenantId', { tenantId });
    if (role) qb.andWhere('u.role = :role', { role });
    if (isActive !== undefined) qb.andWhere('u.isActive = :isActive', { isActive });
    if (search) {
      qb.andWhere(
        `(u.firstName || ' ' || u.lastName) ILIKE :search OR u.email ILIKE :search`,
        { search: `%${search}%` },
      );
    }
    qb.skip((page - 1) * limit).take(limit).orderBy('u.createdAt', 'DESC');
    const [items, total] = await qb.getManyAndCount();
    return { items: items.map((u) => this.toDomain(u)), total };
  }

  async save(user: UserEntity): Promise<UserEntity> {
    const saved = await this.repo.save(this.toOrm(user));
    return this.toDomain(saved);
  }

  async update(user: UserEntity): Promise<UserEntity> {
    const saved = await this.repo.save(this.toOrm(user));
    return this.toDomain(saved);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  private toDomain(orm: UserOrmEntity): UserEntity {
    return new UserEntity(
      orm.id,
      orm.tenantId,
      orm.email,
      orm.passwordHash,
      orm.role as UserRole,
      orm.firstName,
      orm.lastName,
      orm.phone ?? null,
      orm.avatarUrl ?? null,
      orm.isActive,
      orm.emailVerified,
      orm.lastLoginAt ?? null,
      orm.createdAt,
      orm.updatedAt,
    );
  }

  private toOrm(domain: UserEntity): Partial<UserOrmEntity> {
    return {
      id: domain.id,
      tenantId: domain.tenantId,
      email: domain.email,
      passwordHash: domain.passwordHash,
      role: domain.role,
      firstName: domain.firstName,
      lastName: domain.lastName,
      phone: domain.phone ?? undefined,
      avatarUrl: domain.avatarUrl ?? undefined,
      isActive: domain.isActive,
      emailVerified: domain.emailVerified,
      lastLoginAt: domain.lastLoginAt ?? undefined,
    };
  }
}
