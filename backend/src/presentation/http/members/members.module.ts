import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MembersController } from './members.controller';
import { CreateMemberUseCase } from '../../../application/members/use-cases/create-member.use-case';
import { GetMembersUseCase } from '../../../application/members/use-cases/get-members.use-case';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { SubscriptionRepository } from '../../../core/repositories/subscription.repository';
import { MemberTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/member.typeorm-repository';
import { UserTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/user.typeorm-repository';
import { TenantTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/tenant.typeorm-repository';
import { SubscriptionTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/subscription.typeorm-repository';
import { MemberOrmEntity } from '../../../infrastructure/database/typeorm/entities/member.orm-entity';
import { UserOrmEntity } from '../../../infrastructure/database/typeorm/entities/user.orm-entity';
import { TenantOrmEntity } from '../../../infrastructure/database/typeorm/entities/tenant.orm-entity';
import { SubscriptionOrmEntity } from '../../../infrastructure/database/typeorm/entities/subscription.orm-entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([MemberOrmEntity, UserOrmEntity, TenantOrmEntity, SubscriptionOrmEntity]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ secret: c.getOrThrow('JWT_ACCESS_SECRET') }),
    }),
  ],
  controllers: [MembersController],
  providers: [
    CreateMemberUseCase,
    GetMembersUseCase,
    { provide: MemberRepository, useClass: MemberTypeOrmRepository },
    { provide: UserRepository, useClass: UserTypeOrmRepository },
    { provide: TenantRepository, useClass: TenantTypeOrmRepository },
    { provide: SubscriptionRepository, useClass: SubscriptionTypeOrmRepository },
  ],
})
export class MembersModule {}
