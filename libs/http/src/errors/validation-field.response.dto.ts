import { ApiProperty } from '@nestjs/swagger';

export class ValidationFieldResponseDto {
  @ApiProperty({
    readOnly: true,
    example: 'name',
    description: 'The path of the field, with dots and indexes for nested ones',
  })
  public field: string;

  @ApiProperty({
    readOnly: true,
    type: [String],
    example: ['name must be longer than or equal to 1 characters'],
    description: 'One message per rule the field broke',
  })
  public messages: readonly string[];
}
