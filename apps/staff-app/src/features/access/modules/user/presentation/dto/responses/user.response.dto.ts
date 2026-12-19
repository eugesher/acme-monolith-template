import { ApiProperty } from '@nestjs/swagger';

import { UserStatusEnum } from '@acme-libs/kernel';

export class UserResponseDto {
  @ApiProperty({ readOnly: true, example: '4' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'editor@example.com', maxLength: 255 })
  public email: string;

  @ApiProperty({ readOnly: true, enum: UserStatusEnum, example: UserStatusEnum.ACTIVE })
  public status: UserStatusEnum;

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
