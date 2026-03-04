import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import Stripe from 'stripe';
import { SubscriptionRepository } from '../../../core/repositories/subscription.repository';
import { PaymentRepository } from '../../../core/repositories/payment.repository';
import { PlanRepository } from '../../../core/repositories/plan.repository';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { SubscriptionEntity } from '../../../core/entities/subscription.entity';
import { PaymentEntity } from '../../../core/entities/payment.entity';
import { StripeService } from '../../../infrastructure/stripe/stripe.service';
import { MailService } from '../../../infrastructure/mail/mail.service';
import { UserRepository } from '../../../core/repositories/user.repository';

@Injectable()
export class HandleWebhookUseCase {
  private readonly logger = new Logger(HandleWebhookUseCase.name);

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly paymentRepo: PaymentRepository,
    private readonly planRepo: PlanRepository,
    private readonly memberRepo: MemberRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly userRepo: UserRepository,
    private readonly stripeService: StripeService,
    private readonly mailService: MailService,
  ) {}

  async execute(rawBody: Buffer, signature: string): Promise<void> {
    const event = this.stripeService.constructWebhookEvent(rawBody, signature);
    this.logger.log(`Stripe webhook: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case 'invoice.payment_succeeded':
        await this.handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;
      case 'invoice.payment_failed':
        await this.handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      default:
        this.logger.debug(`Unhandled webhook event: ${event.type}`);
    }
  }

  private async handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
    const { memberId, tenantId } = session.metadata ?? {};
    if (!memberId || !tenantId) return;

    const member = await this.memberRepo.findById(memberId);
    if (!member) return;

    // Retrieve the subscription from Stripe to get the price details
    const stripeSubId = session.subscription as string;
    const plan = await this.resolvePlanFromStripeSubscription(stripeSubId, tenantId);
    if (!plan) return;

    const now = new Date();
    const endDate = plan.calculateEndDate(now);

    // Create or update local subscription record
    let subscription = await this.subscriptionRepo.findByStripeSubscriptionId(stripeSubId);
    if (!subscription) {
      subscription = new SubscriptionEntity(
        uuidv4(), tenantId, memberId, plan.id, 'active',
        now, endDate, stripeSubId, session.customer as string,
        null, null, null, null, true, now, now,
      );
      await this.subscriptionRepo.save(subscription);
    }

    // Record the initial payment
    const amountCents = session.amount_total ?? 0;
    const payment = new PaymentEntity(
      uuidv4(), tenantId, memberId, subscription.id,
      session.payment_intent as string, null,
      amountCents, session.currency ?? 'usd', 0,
      'succeeded', 'card', `Membership: ${plan.name}`, {}, now, now,
    );
    await this.paymentRepo.save(payment);

    // Notify member
    const user = await this.userRepo.findById(member.userId);
    if (user) {
      const amt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
        .format(amountCents / 100);
      this.mailService
        .sendPaymentConfirmation(user.email, user.firstName, amt, 'Your Gym')
        .catch(() => {});
    }
  }

  private async handleInvoicePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
    const stripeSubId = invoice.subscription as string;
    if (!stripeSubId) return;

    const subscription = await this.subscriptionRepo.findByStripeSubscriptionId(stripeSubId);
    if (!subscription) return;

    // Extend end date for renewal
    const plan = await this.planRepo.findById(subscription.planId);
    if (plan) {
      subscription.endDate = plan.calculateEndDate(new Date());
      subscription.status = 'active';
      await this.subscriptionRepo.update(subscription);
    }

    // Record renewal payment
    const payment = new PaymentEntity(
      uuidv4(), subscription.tenantId, subscription.memberId, subscription.id,
      invoice.payment_intent as string, invoice.charge as string,
      invoice.amount_paid, invoice.currency, 0,
      'succeeded', 'card', 'Subscription renewal', {}, new Date(), new Date(),
    );
    await this.paymentRepo.save(payment);
  }

  private async handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const stripeSubId = invoice.subscription as string;
    if (!stripeSubId) return;

    const subscription = await this.subscriptionRepo.findByStripeSubscriptionId(stripeSubId);
    if (!subscription) return;

    subscription.status = 'past_due';
    await this.subscriptionRepo.update(subscription);
  }

  private async handleSubscriptionDeleted(stripeSub: Stripe.Subscription): Promise<void> {
    const subscription = await this.subscriptionRepo.findByStripeSubscriptionId(stripeSub.id);
    if (!subscription) return;

    subscription.cancel('Cancelled via Stripe');
    await this.subscriptionRepo.update(subscription);
  }

  private async resolvePlanFromStripeSubscription(stripeSubId: string, tenantId: string) {
    // In production, retrieve from Stripe and match by price ID
    const plans = await this.planRepo.findByTenant(tenantId, true);
    return plans[0] ?? null;
  }
}
