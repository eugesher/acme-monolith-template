import { ApiProperty } from '@nestjs/swagger';

import { AccountStatusEnum } from '@acme-core/domain/account';

export class UserResponseDto {
  @ApiProperty({ readOnly: true, example: '4' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'editor@example.com', maxLength: 255 })
  public email: string;

  @ApiProperty({ readOnly: true, enum: AccountStatusEnum, example: AccountStatusEnum.ACTIVE })
  public status: AccountStatusEnum;

  @ApiProperty({
    readOnly: true,
    type: [String],
    example: ['2', '3'],
    description: 'Sorted by id',
  })
  public roleIds: readonly string[];

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public updatedAt: string;
}
