import { ApiProperty } from '@nestjs/swagger';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';

export class LedgerEntryResponseDto {
  @ApiProperty({ readOnly: true, example: '4210' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'product-archived:12', maxLength: 128 })
  public operationKey: string;

  @ApiProperty({
    readOnly: true,
    enum: LedgerSubjectTypeEnum,
    example: LedgerSubjectTypeEnum.PRODUCT,
  })
  public subjectType: string;

  @ApiProperty({ readOnly: true, example: '12', maxLength: 64 })
  public subjectId: string;

  @ApiProperty({
    readOnly: true,
    enum: LedgerActionEnum,
    example: LedgerActionEnum.PRODUCT_ARCHIVED,
  })
  public action: string;

  @ApiProperty({
    readOnly: true,
    enum: ActorTypeEnum,
    nullable: true,
    example: ActorTypeEnum.STAFF_USER,
    description: 'null for an entry of an action no user did',
  })
  public actorType: string | null;

  @ApiProperty({
    readOnly: true,
    type: String,
    nullable: true,
    example: '2',
    description: 'null for an entry of an action no user did',
  })
  public actorId: string | null;

  @ApiProperty({ readOnly: true, type: Object, example: { title: 'Lamp' } })
  public payload: Record<string, unknown>;

  @ApiProperty({ readOnly: true, format: 'uuid', example: '0b8f4f9e-4c1d-4a8e-9a57-3f1e2d6c7b90' })
  public correlationId: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public occurredAt: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public recordedAt: string;
}
