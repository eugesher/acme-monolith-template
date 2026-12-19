import { ApiProperty } from '@nestjs/swagger';

import { AppNameEnum, HealthLivenessStatusEnum } from '@acme-libs/kernel';

export class HealthLivenessResponseDto {
  @ApiProperty({
    readOnly: true,
    enum: HealthLivenessStatusEnum,
    example: HealthLivenessStatusEnum.OK,
  })
  public status: HealthLivenessStatusEnum;

  @ApiProperty({ readOnly: true, enum: AppNameEnum, example: AppNameEnum.STAFF_APP })
  public app: string;

  @ApiProperty({
    readOnly: true,
    type: 'integer',
    example: 128_000,
    description: 'Whole milliseconds since the process started',
  })
  public uptimeMs: number;
}
