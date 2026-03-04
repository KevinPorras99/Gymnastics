import { Injectable, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { TenantEntity } from '../../../core/entities/tenant.entity';
import { UserEntity } from '../../../core/entities/user.entity';
import { RegisterTenantDto } from '../dtos/register-tenant.dto';
import { LoginResponseDto } from '../dtos/login.dto';
import { MailService } from '../../../infrastructure/mail/mail.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';

@Injectable()
export class RegisterTenantUseCase {
  constructor(
    private readonly tenantRepo: TenantRepository,
    private readonly userRepo: UserRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
    private readonly redisService: RedisService,
  ) {}

  async execute(dto: RegisterTenantDto): Promise<LoginResponseDto> {
    // 1. Verify slug is unique
    const existingTenant = await this.tenantRepo.findBySlug(dto.slug);
    if (existingTenant) {
      throw new ConflictException(`The slug '${dto.slug}' is already taken. Choose a different one.`);
    }

    const now = new Date();

    // 2. Create tenant
    const tenant = new TenantEntity(
      uuidv4(),
      dto.slug,
      dto.gymName,
      dto.email,
      'starter',       // all gyms start on the starter plan
      true,
      100,             // starter plan: max 100 members
      null,
      false,
      now,
      now,
    );
    const savedTenant = await this.tenantRepo.save(tenant);

    // 3. Hash password
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // 4. Create admin user
    const adminUser = new UserEntity(
      uuidv4(),
      savedTenant.id,
      dto.email,
      passwordHash,
      'TENANT_ADMIN',
      dto.firstName,
      dto.lastName,
      null,
      null,
      true,
      false,
      null,
      now,
      now,
    );
    const savedUser = await this.userRepo.save(adminUser);

    // 5. Send welcome email (non-blocking)
    this.mailService
      .sendWelcome(dto.email, dto.firstName, dto.gymName)
      .catch((err) => console.error('Failed to send welcome email:', err));

    // 6. Issue access + refresh tokens
    const jti = uuidv4();
    const accessToken = this.jwtService.sign(
      { sub: savedUser.id, tenantId: savedTenant.id, role: savedUser.role },
      { expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN', '15m') },
    );
    const refreshTtl = 30 * 24 * 60 * 60; // 30 days in seconds
    await this.redisService.storeRefreshToken(savedUser.id, jti, refreshTtl);

    return {
      accessToken,
      user: {
        id: savedUser.id,
        email: savedUser.email,
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        role: savedUser.role,
        tenantId: savedTenant.id,
      },
    };
  }
}
