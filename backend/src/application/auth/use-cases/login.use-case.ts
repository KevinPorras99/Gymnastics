import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { UserRepository } from '../../../core/repositories/user.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { LoginDto, LoginResponseDto } from '../dtos/login.dto';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { TenantSuspendedException } from '../../../core/exceptions/domain.exception';

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async execute(tenantSlug: string, dto: LoginDto): Promise<LoginResponseDto & { refreshToken: string }> {
    // 1. Resolve tenant
    const tenant = await this.tenantRepo.findBySlug(tenantSlug);
    if (!tenant) throw new UnauthorizedException('Invalid credentials');

    if (!tenant.isActive) throw new TenantSuspendedException();

    // 2. Find user within this tenant
    const user = await this.userRepo.findByEmail(tenant.id, dto.email);
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid credentials');

    // 3. Verify password
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    // 4. Record login timestamp
    user.recordLogin();
    await this.userRepo.update(user);

    // 5. Issue tokens
    const jti = uuidv4();
    const accessToken = this.jwtService.sign(
      { sub: user.id, tenantId: tenant.id, role: user.role },
      { expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN', '15m') },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, tenantId: tenant.id, role: user.role, jti },
      {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
      },
    );

    // 6. Store refresh token in Redis
    const refreshTtl = 30 * 24 * 60 * 60;
    await this.redisService.storeRefreshToken(user.id, jti, refreshTtl);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: tenant.id,
      },
    };
  }
}
