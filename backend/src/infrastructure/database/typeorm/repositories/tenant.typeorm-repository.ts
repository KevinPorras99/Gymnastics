import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantRepository, FindTenantsOptions } from '../../../../core/repositories/tenant.repository';
import { TenantEntity } from '../../../../core/entities/tenant.entity';
import { TenantOrmEntity } from '../entities/tenant.orm-entity';

@Injectable()
export class TenantTypeOrmRepository extends TenantRepository {
  constructor(
    @InjectRepository(TenantOrmEntity)
    private readonly repo: Repository<TenantOrmEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<TenantEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  async findBySlug(slug: string): Promise<TenantEntity | null> {
    const orm = await this.repo.findOne({ where: { slug } });
    return orm ? this.toDomain(orm) : null;
  }

  async findAll(options: FindTenantsOptions = {}): Promise<{ items: TenantEntity[]; total: number }> {
    const { isActive, subscriptionPlan, page = 1, limit = 20 } = options;
    const qb = this.repo.createQueryBuilder('t');
    if (isActive !== undefined) qb.andWhere('t.isActive = :isActive', { isActive });
    if (subscriptionPlan) qb.andWhere('t.subscriptionPlan = :plan', { plan: subscriptionPlan });
    qb.skip((page - 1) * limit).take(limit).orderBy('t.createdAt', 'DESC');
    const [items, total] = await qb.getManyAndCount();
    return { items: items.map(this.toDomain), total };
  }

  async save(tenant: TenantEntity): Promise<TenantEntity> {
    const orm = this.toOrm(tenant);
    const saved = await this.repo.save(orm);
    return this.toDomain(saved);
  }

  async update(tenant: TenantEntity): Promise<TenantEntity> {
    const orm = this.toOrm(tenant);
    const saved = await this.repo.save(orm);
    return this.toDomain(saved);
  }

  async countMembers(tenantId: string): Promise<number> {
    const result = await this.repo.manager.query(
      `SELECT COUNT(*) FROM members WHERE tenant_id = $1`,
      [tenantId],
    );
    return parseInt(result[0].count, 10);
  }

  private toDomain(orm: TenantOrmEntity): TenantEntity {
    return new TenantEntity(
      orm.id,
      orm.slug,
      orm.name,
      orm.email,
      orm.subscriptionPlan as 'starter' | 'pro',
      orm.isActive,
      orm.maxMembers,
      orm.stripeAccountId ?? null,
      orm.stripeOnboarded,
      orm.createdAt,
      orm.updatedAt,
    );
  }

  private toOrm(domain: TenantEntity): Partial<TenantOrmEntity> {
    return {
      id: domain.id,
      slug: domain.slug,
      name: domain.name,
      email: domain.email,
      subscriptionPlan: domain.subscriptionPlan,
      isActive: domain.isActive,
      maxMembers: domain.maxMembers,
      stripeAccountId: domain.stripeAccountId ?? undefined,
      stripeOnboarded: domain.stripeOnboarded,
    };
  }
}
