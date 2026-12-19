import { ApiProperty } from '@nestjs/swagger';

export class NoteResponseDto {
  @ApiProperty({ readOnly: true, example: '17' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'product', maxLength: 64 })
  public subjectType: string;

  @ApiProperty({ readOnly: true, example: '42', maxLength: 64 })
  public subjectId: string;

  @ApiProperty({ readOnly: true, example: 'Refund call', maxLength: 100 })
  public title: string;

  @ApiProperty({
    readOnly: true,
    example: 'Customer called about this; refunded manually.',
    maxLength: 4000,
  })
  public body: string;

  @ApiProperty({ readOnly: true, example: '2' })
  public authorId: string;

  @ApiProperty({ readOnly: true, example: false })
  public resolved: boolean;

  @ApiProperty({ readOnly: true, type: 'integer', example: 1 })
  public version: number;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public updatedAt: string;
}
