import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, LessThanOrEqual, Repository } from 'typeorm';
import { SubscriptionRepository, FindSubscriptionsOptions } from '../../../../core/repositories/subscription.repository';
import { SubscriptionEntity, SubscriptionStatus } from '../../../../core/entities/subscription.entity';
import { SubscriptionOrmEntity } from '../entities/subscription.orm-entity';

@Injectable()
export class SubscriptionTypeOrmRepository extends SubscriptionRepository {
  constructor(
    @InjectRepository(SubscriptionOrmEntity)
    private readonly repo: Repository<SubscriptionOrmEntity>,
  ) {
    super();
  }

  async findById(id: string): Promise<SubscriptionEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  async findActiveByMember(memberId: string): Promise<SubscriptionEntity | null> {
    const orm = await this.repo.findOne({
      where: { memberId, status: 'active' },
      order: { endDate: 'DESC' },
    });
    return orm ? this.toDomain(orm) : null;
  }

  async findByStripeSubscriptionId(stripeSubId: string): Promise<SubscriptionEntity | null> {
    const orm = await this.repo.findOne({ where: { stripeSubscriptionId: stripeSubId } });
    return orm ? this.toDomain(orm) : null;
  }

  async findAll(options: FindSubscriptionsOptions): Promise<{ items: SubscriptionEntity[]; total: number }> {
    const { tenantId, memberId, status, page = 1, limit = 20 } = options;
    const qb = this.repo.createQueryBuilder('s').where('s.tenantId = :tenantId', { tenantId });
    if (memberId) qb.andWhere('s.memberId = :memberId', { memberId });
    if (status) qb.andWhere('s.status = :status', { status });
    qb.skip((page - 1) * limit).take(limit).orderBy('s.createdAt', 'DESC');
    const [items, total] = await qb.getManyAndCount();
    return { items: items.map(this.toDomain), total };
  }

  async findExpiringSoon(tenantId: string, daysAhead: number): Promise<SubscriptionEntity[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + daysAhead);
    const orms = await this.repo.find({
      where: {
        tenantId,
        status: 'active',
        endDate: LessThanOrEqual(futureDate),
      },
    });
    return orms.map(this.toDomain);
  }

  async save(sub: SubscriptionEntity): Promise<SubscriptionEntity> {
    const saved = await this.repo.save(this.toOrm(sub));
    return this.toDomain(saved);
  }

  async update(sub: SubscriptionEntity): Promise<SubscriptionEntity> {
    const saved = await this.repo.save(this.toOrm(sub));
    return this.toDomain(saved);
  }

  async countByStatus(tenantId: string, status: SubscriptionStatus): Promise<number> {
    return this.repo.count({ where: { tenantId, status } });
  }

  private toDomain(orm: SubscriptionOrmEntity): SubscriptionEntity {
    return new SubscriptionEntity(
      orm.id,
      orm.tenantId,
      orm.memberId,
      orm.planId,
      orm.status as SubscriptionStatus,
      orm.startDate,
      orm.endDate,
      orm.stripeSubscriptionId ?? null,
      orm.stripeCustomerId ?? null,
      orm.cancelledAt ?? null,
      orm.cancellationReason ?? null,
      orm.pausedAt ?? null,
      orm.pauseUntil ?? null,
      orm.autoRenew,
      orm.createdAt,
      orm.updatedAt,
    );
  }

  private toOrm(domain: SubscriptionEntity): Partial<SubscriptionOrmEntity> {
    return {
      id: domain.id,
      tenantId: domain.tenantId,
      memberId: domain.memberId,
      planId: domain.planId,
      status: domain.status,
      startDate: domain.startDate,
      endDate: domain.endDate,
      stripeSubscriptionId: domain.stripeSubscriptionId ?? undefined,
      stripeCustomerId: domain.stripeCustomerId ?? undefined,
      cancelledAt: domain.cancelledAt ?? undefined,
      cancellationReason: domain.cancellationReason ?? undefined,
      pausedAt: domain.pausedAt ?? undefined,
      pauseUntil: domain.pauseUntil ?? undefined,
      autoRenew: domain.autoRenew,
    };
  }
}
