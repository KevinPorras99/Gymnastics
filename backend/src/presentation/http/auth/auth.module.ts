import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { RegisterTenantUseCase } from '../../../application/auth/use-cases/register-tenant.use-case';
import { LoginUseCase } from '../../../application/auth/use-cases/login.use-case';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { TenantTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/tenant.typeorm-repository';
import { UserTypeOrmRepository } from '../../../infrastructure/database/typeorm/repositories/user.typeorm-repository';
import { TenantOrmEntity } from '../../../infrastructure/database/typeorm/entities/tenant.orm-entity';
import { UserOrmEntity } from '../../../infrastructure/database/typeorm/entities/user.orm-entity';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: config.get('JWT_ACCESS_EXPIRES_IN', '15m') },
      }),
    }),
    TypeOrmModule.forFeature([TenantOrmEntity, UserOrmEntity]),
  ],
  controllers: [AuthController],
  providers: [
    JwtStrategy,
    RegisterTenantUseCase,
    LoginUseCase,
    { provide: TenantRepository, useClass: TenantTypeOrmRepository },
    { provide: UserRepository, useClass: UserTypeOrmRepository },
  ],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
