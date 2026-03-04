import { Injectable } from '@nestjs/common';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { SubscriptionRepository } from '../../../core/repositories/subscription.repository';
import { MemberResponseDto } from '../dtos/create-member.dto';

export interface GetMembersQuery {
  tenantId: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetMembersResult {
  items: MemberResponseDto[];
  total: number;
  page: number;
  totalPages: number;
}

@Injectable()
export class GetMembersUseCase {
  constructor(
    private readonly memberRepo: MemberRepository,
    private readonly subscriptionRepo: SubscriptionRepository,
  ) {}

  async execute(query: GetMembersQuery): Promise<GetMembersResult> {
    const { tenantId, search, page = 1, limit = 20 } = query;
    const { items, total } = await this.memberRepo.findAll({ tenantId, search, page, limit });

    const membersWithSubs = await Promise.all(
      items.map(async (member) => {
        const subscription = await this.subscriptionRepo.findActiveByMember(member.id);
        return {
          id: member.id,
          userId: member.userId,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          phone: member.phone,
          memberNumber: member.memberNumber,
          qrIdentifier: member.qrIdentifier,
          joinedAt: member.joinedAt,
          isActive: member.isActive,
          subscription: subscription
            ? {
                id: subscription.id,
                status: subscription.status,
                endDate: subscription.endDate,
                planName: '',
              }
            : null,
        };
      }),
    );

    return {
      items: membersWithSubs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
