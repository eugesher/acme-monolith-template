import { ApiProperty } from '@nestjs/swagger';

import {
  AppNameEnum,
  HealthDependencyStatusEnum,
  HealthReadinessStatusEnum,
} from '@acme-libs/kernel';

class HealthReadinessDependencyResponseDto {
  @ApiProperty({
    readOnly: true,
    enum: HealthDependencyStatusEnum,
    example: HealthDependencyStatusEnum.OK,
  })
  public status: HealthDependencyStatusEnum;

  @ApiProperty({ readOnly: true, type: 'integer', nullable: true, example: 3 })
  public latencyMs: number | null;
}

class HealthReadinessDependencyMapResponseDto {
  @ApiProperty({ readOnly: true, type: HealthReadinessDependencyResponseDto })
  public database: HealthReadinessDependencyResponseDto;

  @ApiProperty({ readOnly: true, type: HealthReadinessDependencyResponseDto })
  public cache: HealthReadinessDependencyResponseDto;
}

export class HealthReadinessResponseDto {
  @ApiProperty({
    readOnly: true,
    enum: HealthReadinessStatusEnum,
    example: HealthReadinessStatusEnum.READY,
  })
  public status: HealthReadinessStatusEnum;

  @ApiProperty({ readOnly: true, enum: AppNameEnum, example: AppNameEnum.STAFF_APP })
  public app: string;

  @ApiProperty({ readOnly: true, type: HealthReadinessDependencyMapResponseDto })
  public dependencies: HealthReadinessDependencyMapResponseDto;
}
