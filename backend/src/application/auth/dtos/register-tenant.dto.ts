import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterTenantDto {
  @ApiProperty({ example: 'Iron Gym' })
  @IsString()
  @MaxLength(255)
  gymName: string;

  /** Used as subdomain / URL slug: only lowercase letters, numbers, hyphens */
  @ApiProperty({ example: 'iron-gym' })
  @IsString()
  @Matches(/^[a-z0-9-]{3,63}$/, {
    message: 'Slug must be 3-63 characters: lowercase letters, numbers, hyphens only',
  })
  slug: string;

  @ApiProperty({ example: 'owner@irongym.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'securePassword123!' })
  @IsString()
  @MinLength(8)
  password: string;
}
