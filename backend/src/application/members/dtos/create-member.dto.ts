import {
  IsEmail, IsString, IsOptional, IsDateString, MaxLength, IsPhoneNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMemberDto {
  @ApiProperty({ example: 'Jane' })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '+1-555-123-4567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: '1990-05-15' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: { name: 'John Smith', phone: '+1-555-987-6543', relation: 'Spouse' } })
  @IsOptional()
  emergencyContact?: { name: string; phone: string; relation: string };

  @ApiPropertyOptional({ example: 'plan-uuid-here' })
  @IsOptional()
  @IsString()
  planId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class MemberResponseDto {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  memberNumber: string | null;
  qrIdentifier: string;
  joinedAt: Date;
  isActive: boolean;
  subscription?: {
    id: string;
    status: string;
    endDate: Date;
    planName: string;
  } | null;
}
