import { ApiProperty } from '@nestjs/swagger';

export class QueueFailedJobResponseDto {
  @ApiProperty({ readOnly: true, example: '42' })
  public id: string;

  @ApiProperty({
    readOnly: true,
    type: Object,
    example: { operationKey: 'product-created:12' },
    description: 'The payload the job was queued with',
  })
  public payload: unknown;

  @ApiProperty({ readOnly: true, type: 'integer', example: 3 })
  public attempts: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 3 })
  public attemptsMade: number;

  @ApiProperty({
    readOnly: true,
    type: String,
    nullable: true,
    example: 'Data too long for column',
  })
  public failedReason: string | null;

  @ApiProperty({ readOnly: true, type: [String], example: ['Error: Data too long for column'] })
  public stacktrace: readonly string[];

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({
    readOnly: true,
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-01-01T00:00:00.500Z',
  })
  public processedAt: string | null;

  @ApiProperty({
    readOnly: true,
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-01-01T00:00:01.000Z',
  })
  public failedAt: string | null;
}
