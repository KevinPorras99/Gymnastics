import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ValidateQrDto {
  @ApiProperty({ description: 'JWT QR token scanned from member QR code' })
  @IsString()
  token: string;

  @ApiPropertyOptional({ example: 'main' })
  @IsOptional()
  @IsString()
  doorId?: string;
}

export class QrAccessResultDto {
  granted: boolean;
  message: string;
  member?: {
    id: string;
    firstName: string;
    lastName: string;
    memberNumber: string | null;
    photoUrl: string | null;
  };
  subscription?: {
    status: string;
    endDate: Date;
    planName: string;
  };
  denialReason?: string;
}

export class GenerateQrResponseDto {
  /** Base64-encoded PNG data URL for the QR code image */
  dataUrl: string;
  svg: string;
  /** The JWT token embedded in the QR — valid for 5 minutes, single use */
  token: string;
  expiresAt: Date;
}
