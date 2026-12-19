import { ApiProperty } from '@nestjs/swagger';

import { ValidationFieldResponseDto } from './validation-field.response.dto';

export class ValidationFailedDetailsResponseDto {
  @ApiProperty({
    readOnly: true,
    type: [ValidationFieldResponseDto],
    description: 'The refused fields; empty for a body that is not valid JSON',
  })
  public fields: readonly ValidationFieldResponseDto[];
}
