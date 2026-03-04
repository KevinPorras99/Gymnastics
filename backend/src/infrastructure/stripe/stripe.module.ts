import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { StripeService } from './stripe.service';

export const STRIPE_CLIENT = 'STRIPE_CLIENT';

@Module({
  providers: [
    {
      provide: STRIPE_CLIENT,
      useFactory: (config: ConfigService) =>
        new Stripe(config.getOrThrow('STRIPE_SECRET_KEY'), {
          apiVersion: '2023-10-16',
          typescript: true,
        }),
      inject: [ConfigService],
    },
    StripeService,
  ],
  exports: [StripeService],
})
export class StripeModule {}
