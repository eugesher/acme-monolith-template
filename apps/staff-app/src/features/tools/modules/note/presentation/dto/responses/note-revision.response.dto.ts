import { ApiProperty } from '@nestjs/swagger';

export class NoteRevisionResponseDto {
  @ApiProperty({ readOnly: true, example: '4210' })
  public id: string;

  @ApiProperty({ readOnly: true, example: '17' })
  public noteId: string;

  @ApiProperty({
    readOnly: true,
    type: 'integer',
    example: 2,
    description: 'The version of the note this update made',
  })
  public noteVersion: number;

  @ApiProperty({ readOnly: true, example: 'Refund call', maxLength: 100 })
  public titleBefore: string;

  @ApiProperty({ readOnly: true, example: 'Refund calls', maxLength: 100 })
  public titleAfter: string;

  @ApiProperty({
    readOnly: true,
    example: 'Customer called about this; refunded manually.',
    maxLength: 4000,
  })
  public bodyBefore: string;

  @ApiProperty({
    readOnly: true,
    example: 'Customer called twice; refunded manually on the second call.',
    maxLength: 4000,
  })
  public bodyAfter: string;

  @ApiProperty({ readOnly: true, example: '2' })
  public editorId: string;

  @ApiProperty({
    readOnly: true,
    format: 'uuid',
    example: 'b1e0c5d2-8f3a-4e6b-9c7d-1a2b3c4d5e6f',
    description: 'The x-correlation-id of the request that made the update',
  })
  public correlationId: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.120Z' })
  public recordedAt: string;
}
