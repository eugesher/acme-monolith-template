import { ApiProperty } from '@nestjs/swagger';

export class TagResponseDto {
  @ApiProperty({ readOnly: true, example: '300' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'fragile', maxLength: 64 })
  public name: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public updatedAt: string;
}
