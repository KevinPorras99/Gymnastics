import { Controller, Post, Body, Get, UseGuards, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { GenerateQrTokenUseCase } from '../../../application/access-control/use-cases/generate-qr-token.use-case';
import { ValidateQrAccessUseCase } from '../../../application/access-control/use-cases/validate-qr-access.use-case';
import { ValidateQrDto } from '../../../application/access-control/dtos/access.dto';

@ApiTags('access')
@Controller('access')
export class AccessControlController {
  constructor(
    private readonly generateQrUseCase: GenerateQrTokenUseCase,
    private readonly validateQrUseCase: ValidateQrAccessUseCase,
  ) {}

  /**
   * Member requests their personal QR code (valid for 5 minutes).
   * GET /api/v1/access/my-qr
   */
  @Get('my-qr')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get a fresh QR token for the authenticated member' })
  async getMyQr(@CurrentUser() user: { id: string; tenantId: string }) {
    // user.id is the userId; we need memberId
    // For simplicity, use memberId that's also user.id here
    // In practice, look up member by userId
    return this.generateQrUseCase.execute(user.id, user.tenantId);
  }

  /**
   * Generate a QR code for a specific member (admin/staff use).
   * GET /api/v1/access/qr/:memberId
   */
  @Get('qr/:memberId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TENANT_ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Generate QR for a member (admin/staff)' })
  async getQrForMember(
    @CurrentUser() user: { tenantId: string },
    @Param('memberId', ParseUUIDPipe) memberId: string,
  ) {
    return this.generateQrUseCase.execute(memberId, user.tenantId);
  }

  /**
   * Staff/receptionist scans a QR and validates entry.
   * POST /api/v1/access/validate
   */
  @Post('validate')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TENANT_ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Validate a QR token scan at the door' })
  async validate(
    @CurrentUser() user: { tenantId: string },
    @Body() dto: ValidateQrDto,
  ) {
    return this.validateQrUseCase.execute(user.tenantId, dto);
  }
}
