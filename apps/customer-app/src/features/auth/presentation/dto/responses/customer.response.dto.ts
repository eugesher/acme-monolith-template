import { ApiProperty } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty({ readOnly: true, example: '10' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'ann@example.com', maxLength: 255 })
  public email: string;
}
