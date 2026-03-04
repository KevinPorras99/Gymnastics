import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './presentation/http/auth/auth.module';
import { TenantsModule } from './presentation/http/tenants/tenants.module';
import { MembersModule } from './presentation/http/members/members.module';
import { PlansModule } from './presentation/http/plans/plans.module';
import { SubscriptionsModule } from './presentation/http/subscriptions/subscriptions.module';
import { PaymentsModule } from './presentation/http/payments/payments.module';
import { AccessControlModule } from './presentation/http/access-control/access-control.module';
import { ClassesModule } from './presentation/http/classes/classes.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { MailModule } from './infrastructure/mail/mail.module';

@Module({
  imports: [
    // ── Configuration (loads .env) ─────────────────────────────────────────
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),

    // ── Rate Limiting ──────────────────────────────────────────────────────
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('THROTTLE_TTL', 60) * 1000,
          limit: config.get<number>('THROTTLE_LIMIT', 100),
        },
      ],
    }),

    // ── Task Scheduling (subscription expiry jobs) ─────────────────────────
    ScheduleModule.forRoot(),

    // ── Database ───────────────────────────────────────────────────────────
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get('DB_USER', 'gymdb_user'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME', 'gymdb'),
        autoLoadEntities: true,
        synchronize: false, // Always use migrations in production
        logging: config.get('NODE_ENV') === 'development',
        ssl: config.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
    }),

    // ── Infrastructure ─────────────────────────────────────────────────────
    RedisModule,
    MailModule,

    // ── Feature Modules ────────────────────────────────────────────────────
    AuthModule,
    TenantsModule,
    MembersModule,
    PlansModule,
    SubscriptionsModule,
    PaymentsModule,
    AccessControlModule,
    ClassesModule,
  ],
})
export class AppModule {}
