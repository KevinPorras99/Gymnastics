import { Injectable, ConflictException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcryptjs';
import { MemberRepository } from '../../../core/repositories/member.repository';
import { UserRepository } from '../../../core/repositories/user.repository';
import { TenantRepository } from '../../../core/repositories/tenant.repository';
import { UserEntity } from '../../../core/entities/user.entity';
import { MemberEntity } from '../../../core/entities/member.entity';
import { CreateMemberDto, MemberResponseDto } from '../dtos/create-member.dto';
import { PlanLimitReachedException, TenantSuspendedException } from '../../../core/exceptions/domain.exception';
import { MailService } from '../../../infrastructure/mail/mail.service';

@Injectable()
export class CreateMemberUseCase {
  constructor(
    private readonly memberRepo: MemberRepository,
    private readonly userRepo: UserRepository,
    private readonly tenantRepo: TenantRepository,
    private readonly mailService: MailService,
  ) {}

  async execute(tenantId: string, dto: CreateMemberDto): Promise<MemberResponseDto> {
    const now = new Date();

    // 1. Validate tenant
    const tenant = await this.tenantRepo.findById(tenantId);
    if (!tenant) throw new Error('Tenant not found');
    if (!tenant.isActive) throw new TenantSuspendedException();

    // 2. Enforce plan member limit
    const currentCount = await this.memberRepo.countByTenant(tenantId);
    if (!tenant.canAddMember(currentCount)) {
      throw new PlanLimitReachedException(tenant.maxMembers);
    }

    // 3. Check for duplicate email within tenant
    const existingUser = await this.userRepo.findByEmail(tenantId, dto.email);
    if (existingUser) throw new ConflictException('A member with this email already exists');

    // 4. Create user account (temporary random password — member sets their own via email)
    const tempPassword = uuidv4().slice(0, 12);
    const passwordHash = await bcrypt.hash(tempPassword, 12);
    const memberNumber = `M${String(currentCount + 1).padStart(5, '0')}`;

    const user = new UserEntity(
      uuidv4(),
      tenantId,
      dto.email,
      passwordHash,
      'MEMBER',
      dto.firstName,
      dto.lastName,
      dto.phone ?? null,
      null,
      true,
      false,
      null,
      now,
      now,
    );
    const savedUser = await this.userRepo.save(user);

    // 5. Create member profile
    const member = new MemberEntity(
      uuidv4(),
      savedUser.id,
      tenantId,
      memberNumber,
      dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
      dto.emergencyContact ?? null,
      null,
      null,
      uuidv4(), // unique QR identifier
      null,
      now,
      dto.notes ?? null,
      now,
      now,
    );
    const savedMember = await this.memberRepo.save(member);

    // 6. Send welcome email with login instructions
    this.mailService
      .sendWelcome(dto.email, dto.firstName, 'Your Gym')
      .catch((err) => console.error('Welcome email failed:', err));

    return {
      id: savedMember.id,
      userId: savedUser.id,
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
      phone: savedUser.phone,
      memberNumber: savedMember.memberNumber,
      qrIdentifier: savedMember.qrIdentifier,
      joinedAt: savedMember.joinedAt,
      isActive: savedUser.isActive,
      subscription: null,
    };
  }
}
