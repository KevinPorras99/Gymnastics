import {
  Controller, Post, Body, Headers, Res, HttpCode, HttpStatus, Version,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { RegisterTenantUseCase } from '../../../application/auth/use-cases/register-tenant.use-case';
import { LoginUseCase } from '../../../application/auth/use-cases/login.use-case';
import { RegisterTenantDto } from '../../../application/auth/dtos/register-tenant.dto';
import { LoginDto } from '../../../application/auth/dtos/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerTenantUseCase: RegisterTenantUseCase,
    private readonly loginUseCase: LoginUseCase,
  ) {}

  /**
   * Register a new gym (tenant) + owner admin account.
   * POST /api/v1/auth/register
   */
  @Post('register')
  @ApiOperation({ summary: 'Register a new gym and admin account' })
  async register(@Body() dto: RegisterTenantDto) {
    return this.registerTenantUseCase.execute(dto);
  }

  /**
   * Login for any user (admin, staff, or member).
   * The tenant slug is passed via the X-Tenant-Slug header.
   * POST /api/v1/auth/login
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login — requires X-Tenant-Slug header' })
  @ApiHeader({ name: 'X-Tenant-Slug', description: 'Gym identifier slug', required: true })
  async login(
    @Headers('x-tenant-slug') tenantSlug: string,
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.loginUseCase.execute(tenantSlug, dto);
    // Set refresh token as HttpOnly cookie
    res.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      path: '/api/v1/auth/refresh',
    });
    // Don't include refresh token in response body
    const { refreshToken: _rt, ...response } = result;
    return response;
  }

  /**
   * Logout — clears refresh token cookie.
   * POST /api/v1/auth/logout
   */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Logout — clears refresh token' })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refresh_token', { path: '/api/v1/auth/refresh' });
  }
}
