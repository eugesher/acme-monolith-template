import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsEnumList, IsOptionalField, Trim } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleAggregate } from '../../../domain';

export class RoleCreateRequestDto {
  @ApiProperty({
    example: 'auditor',
    minLength: RoleAggregate.NAME_MIN_LENGTH,
    maxLength: RoleAggregate.NAME_MAX_LENGTH,
    description: 'Trimmed',
  })
  @Trim()
  @IsString()
  @MinLength(RoleAggregate.NAME_MIN_LENGTH)
  @MaxLength(RoleAggregate.NAME_MAX_LENGTH)
  public name: string;

  @ApiPropertyOptional({
    example: 'Reads the ledger',
    minLength: 1,
    maxLength: RoleAggregate.DESCRIPTION_MAX_LENGTH,
    description: 'Trimmed',
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(RoleAggregate.DESCRIPTION_MAX_LENGTH)
  public description?: string;

  @IsEnumList(PermissionCodeEnum, {
    example: [PermissionCodeEnum.LEDGER_READ],
    maxItems: Object.keys(PermissionCodeEnum).length,
  })
  public permissionCodes: PermissionCodeEnum[];
}
