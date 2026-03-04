import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { SubscriptionRepository } from '../../../core/repositories/subscription.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { AccessLogRepository } from '../../../core/repositories/access-log.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { AccessLogEntity } from '../../../core/entities/access-log.entity';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { QrAccessResultDto, ValidateQrDto } from '../dtos/access.dto';

@Injectable()
export class ValidateQrAccessUseCase {
  private readonly logger = new Logger(ValidateQrAccessUseCase.name);

  constructor(
    private readonly memberRepo: MemberRepository,
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly accessLogRepo: AccessLogRepository,
    private readonly userRepo: UserRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async execute(tenantId: string, dto: ValidateQrDto): Promise<QrAccessResultDto> {
    const doorId = dto.doorId ?? 'main';
    const now = new Date();

    // ─── Helper to log a denial ──────────────────────────────────────────────
    const deny = async (reason: string, memberId?: string, jti?: string): Promise<QrAccessResultDto> => {
      const log = new AccessLogEntity(
        uuidv4(), tenantId, memberId ?? null, doorId, 'entry', 'qr', false,
        reason as any, jti ?? null, now, now,
      );
      await this.accessLogRepo.save(log).catch(() => {});
      return { granted: false, message: 'Access denied', denialReason: reason };
    };

    // 1. Verify and decode the JWT
    let payload: { jti: string; tenantId: string; type: string };
    try {
      payload = this.jwtService.verify(dto.token, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      });
    } catch {
      return deny('invalid_token');
    }

    if (payload.type !== 'qr_access') return deny('invalid_token');

    // 2. Consume the token from Redis (atomic single-use check)
    const memberId = await this.redisService.consumeQrToken(payload.jti);
    if (!memberId) return deny('invalid_token', undefined, payload.jti);

    // 3. Tenant isolation check
    if (payload.tenantId !== tenantId) return deny('invalid_token', memberId, payload.jti);

    // 4. Load member + user
    const member = await this.memberRepo.findById(memberId);
    if (!member) return deny('invalid_token', memberId, payload.jti);

    const user = await this.userRepo.findById(member.userId);
    if (!user || !user.isActive) return deny('suspended', memberId, payload.jti);

    // 5. Check tenant is active
    const tenant = await this.tenantRepo.findById(tenantId);
    if (!tenant?.isActive) return deny('tenant_inactive', memberId, payload.jti);

    // 6. Check active subscription
    const subscription = await this.subscriptionRepo.findActiveByMember(memberId);
    if (!subscription) return deny('no_subscription', memberId, payload.jti);
    if (!subscription.isActive) return deny('expired', memberId, payload.jti);

    // 7. Log successful entry
    const log = new AccessLogEntity(
      uuidv4(), tenantId, memberId, doorId, 'entry', 'qr', true, null, payload.jti, now, now,
    );
    await this.accessLogRepo.save(log);

    this.logger.log(`Access GRANTED: member=${memberId} tenant=${tenantId} door=${doorId}`);

    return {
      granted: true,
      message: `Welcome, ${user.firstName}!`,
      member: {
        id: member.id,
        firstName: user.firstName,
        lastName: user.lastName,
        memberNumber: member.memberNumber,
        photoUrl: member.photoUrl,
      },
      subscription: {
        status: subscription.status,
        endDate: subscription.endDate,
        planName: '',
      },
    };
  }
}
