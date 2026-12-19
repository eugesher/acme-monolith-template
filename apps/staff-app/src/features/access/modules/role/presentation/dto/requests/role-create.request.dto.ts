import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsEnumList, IsOptionalField, Trim } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-libs/kernel';

export class RoleCreateRequestDto {
  @ApiProperty({ example: 'auditor', minLength: 1, maxLength: 64, description: 'Trimmed' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  public name: string;

  @ApiPropertyOptional({
    example: 'Reads the ledger',
    minLength: 1,
    maxLength: 255,
    description: 'Trimmed',
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  public description?: string;

  @IsEnumList(PermissionCodeEnum, {
    example: [PermissionCodeEnum.LEDGER_READ],
    maxItems: Object.keys(PermissionCodeEnum).length,
  })
  public permissionCodes: PermissionCodeEnum[];
}
