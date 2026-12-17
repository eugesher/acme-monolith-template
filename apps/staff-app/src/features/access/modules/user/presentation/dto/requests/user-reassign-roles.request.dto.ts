import { ArrayMaxSize, IsArray } from 'class-validator';

import { IsEntityId } from '@acme-libs/http';

export class UserReassignRolesRequestDto {
  @IsEntityId({
    example: ['2', '3'],
    description: 'The ids of the roles the staff user keeps, up to 20; an empty list clears them',
    each: true,
  })
  @IsArray()
  @ArrayMaxSize(20)
  public roleIds: string[];
}
