import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { PlanRepository } from '../../../core/repositories/plan.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { StripeService } from '../../../infrastructure/stripe/stripe.service';

export interface CreateCheckoutDto {
  memberId: string;
  planId: string;
}

export interface CheckoutSessionResult {
  sessionUrl: string;
  sessionId: string;
}

@Injectable()
export class CreateCheckoutSessionUseCase {
  constructor(
    private readonly memberRepo: MemberRepository,
    private readonly planRepo: PlanRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly userRepo: UserRepository,
    private readonly stripeService: StripeService,
    private readonly config: ConfigService,
  ) {}

  async execute(tenantId: string, dto: CreateCheckoutDto): Promise<CheckoutSessionResult> {
    const [member, plan, tenant] = await Promise.all([
      this.memberRepo.findById(dto.memberId),
      this.planRepo.findById(dto.planId),
      this.tenantRepo.findById(tenantId),
    ]);

    if (!member) throw new NotFoundException('Member not found');
    if (!plan || plan.tenantId !== tenantId) throw new NotFoundException('Plan not found');
    if (!tenant) throw new NotFoundException('Tenant not found');
    if (!tenant.stripeAccountId || !tenant.stripeOnboarded) {
      throw new BadRequestException('This gym has not completed Stripe onboarding yet');
    }
    if (!plan.stripePriceId) {
      throw new BadRequestException('This plan does not have a Stripe price configured');
    }

    const user = await this.userRepo.findById(member.userId);
    if (!user) throw new NotFoundException('Member user not found');

    const appUrl = this.config.get('APP_URL', 'http://localhost:3000');

    const session = await this.stripeService.createCheckoutSession({
      priceId: plan.stripePriceId,
      memberId: dto.memberId,
      tenantId,
      tenantStripeAccountId: tenant.stripeAccountId,
      successUrl: `${appUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${appUrl}/payment/cancel`,
      memberEmail: user.email,
      memberName: user.fullName,
    });

    return { sessionUrl: session.url!, sessionId: session.id };
  }
}
