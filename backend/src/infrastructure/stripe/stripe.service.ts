import { Injectable, Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { STRIPE_CLIENT } from './stripe.module';

export interface CreateCheckoutSessionParams {
  customerId?: string;
  priceId: string;
  memberId: string;
  tenantId: string;
  tenantStripeAccountId: string;
  successUrl: string;
  cancelUrl: string;
  memberEmail: string;
  memberName: string;
}

export interface CreateCustomerParams {
  email: string;
  name: string;
  tenantStripeAccountId: string;
  metadata?: Record<string, string>;
}

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);

  constructor(
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly config: ConfigService,
  ) {}

  /**
   * Create or retrieve a Stripe customer on the connected account (gym's Stripe account).
   */
  async createCustomer(params: CreateCustomerParams): Promise<Stripe.Customer> {
    return this.stripe.customers.create(
      {
        email: params.email,
        name: params.name,
        metadata: params.metadata ?? {},
      },
      { stripeAccount: params.tenantStripeAccountId },
    );
  }

  /**
   * Create a Checkout Session for a gym member to subscribe.
   * Uses Stripe Connect to route payments through the gym's account.
   */
  async createCheckoutSession(params: CreateCheckoutSessionParams): Promise<Stripe.Checkout.Session> {
    const platformFeePercent = this.config.get<number>('STRIPE_PLATFORM_FEE_PERCENT', 2.5);

    return this.stripe.checkout.sessions.create(
      {
        payment_method_types: ['card'],
        mode: 'subscription',
        customer: params.customerId,
        customer_email: params.customerId ? undefined : params.memberEmail,
        line_items: [{ price: params.priceId, quantity: 1 }],
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        subscription_data: {
          application_fee_percent: platformFeePercent,
          metadata: {
            memberId: params.memberId,
            tenantId: params.tenantId,
          },
        },
        metadata: {
          memberId: params.memberId,
          tenantId: params.tenantId,
        },
      },
      { stripeAccount: params.tenantStripeAccountId },
    );
  }

  /**
   * Cancel a subscription immediately.
   */
  async cancelSubscription(
    stripeSubscriptionId: string,
    tenantStripeAccountId: string,
  ): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.cancel(stripeSubscriptionId, {}, { stripeAccount: tenantStripeAccountId });
  }

  /**
   * Verify Stripe webhook signature and return the parsed event.
   */
  constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
    const secret = this.config.getOrThrow('STRIPE_WEBHOOK_SECRET');
    return this.stripe.webhooks.constructEvent(payload, signature, secret);
  }

  /**
   * Create a Stripe Connect OAuth link for a gym to connect their Stripe account.
   */
  async createConnectAccountLink(tenantId: string, returnUrl: string, refreshUrl: string): Promise<string> {
    const account = await this.stripe.accounts.create({
      type: 'express',
      metadata: { tenantId },
    });

    const link = await this.stripe.accountLinks.create({
      account: account.id,
      return_url: returnUrl,
      refresh_url: refreshUrl,
      type: 'account_onboarding',
    });

    return link.url;
  }

  /**
   * Retrieve the current status of a Stripe Connect account.
   */
  async getAccountStatus(stripeAccountId: string): Promise<Stripe.Account> {
    return this.stripe.accounts.retrieve(stripeAccountId);
  }
}
