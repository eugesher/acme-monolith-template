import { ApiProperty } from '@nestjs/swagger';

export class RoleShortResponseDto {
  @ApiProperty({ readOnly: true, example: '2' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'editor', maxLength: 64 })
  public name: string;
}
