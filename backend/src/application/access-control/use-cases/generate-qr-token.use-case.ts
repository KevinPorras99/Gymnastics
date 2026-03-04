import { Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { QrTokenRepository } from '../../../core/repositories/qr-token.repository';
import { QrTokenEntity } from '../../../core/entities/qr-token.entity';
import { QrService } from '../../../infrastructure/qr/qr.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { GenerateQrResponseDto } from '../dtos/access.dto';

const QR_TTL_SECONDS = 5 * 60; // 5 minutes

@Injectable()
export class GenerateQrTokenUseCase {
  constructor(
    private readonly memberRepo: MemberRepository,
    private readonly qrTokenRepo: QrTokenRepository,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly qrService: QrService,
    private readonly redisService: RedisService,
  ) {}

  async execute(memberId: string, tenantId: string): Promise<GenerateQrResponseDto> {
    // 1. Verify the member exists
    const member = await this.memberRepo.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');

    const jti = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + QR_TTL_SECONDS * 1000);

    // 2. Persist QR token record
    const qrToken = new QrTokenEntity(uuidv4(), tenantId, memberId, jti, false, null, expiresAt, now);
    await this.qrTokenRepo.save(qrToken);

    // 3. Store in Redis for fast single-use validation
    await this.redisService.storeQrToken(jti, memberId, QR_TTL_SECONDS);

    // 4. Sign a short-lived JWT containing the JTI (NOT the member ID — JTI is the opaque handle)
    const token = this.jwtService.sign(
      { jti, tenantId, type: 'qr_access' },
      {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
        expiresIn: `${QR_TTL_SECONDS}s`,
      },
    );

    // 5. Generate QR code image from the JWT token
    const { dataUrl, svg } = await this.qrService.generate(token);

    return { dataUrl, svg, token, expiresAt };
  }
}
