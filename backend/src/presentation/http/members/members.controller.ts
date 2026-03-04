import {
  Controller, Get, Post, Param, Body, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { Roles } from '../../decorators/roles.decorator';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { CreateMemberUseCase } from '../../../application/members/use-cases/create-member.use-case';
import { GetMembersUseCase } from '../../../application/members/use-cases/get-members.use-case';
import { CreateMemberDto } from '../../../application/members/dtos/create-member.dto';

@ApiTags('members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('members')
export class MembersController {
  constructor(
    private readonly createMemberUseCase: CreateMemberUseCase,
    private readonly getMembersUseCase: GetMembersUseCase,
  ) {}

  @Get()
  @Roles('TENANT_ADMIN', 'STAFF')
  @ApiOperation({ summary: 'List all members for the current tenant' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAll(
    @CurrentUser() user: { tenantId: string },
    @Query('search') search?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.getMembersUseCase.execute({ tenantId: user.tenantId, search, page: +page, limit: +limit });
  }

  @Post()
  @Roles('TENANT_ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Register a new member' })
  async create(
    @CurrentUser() user: { tenantId: string },
    @Body() dto: CreateMemberDto,
  ) {
    return this.createMemberUseCase.execute(user.tenantId, dto);
  }
}
