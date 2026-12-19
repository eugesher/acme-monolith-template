import { ApiProperty } from '@nestjs/swagger';

export class TagShortResponseDto {
  @ApiProperty({ readOnly: true, example: '300' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'fragile', maxLength: 64 })
  public name: string;
}
