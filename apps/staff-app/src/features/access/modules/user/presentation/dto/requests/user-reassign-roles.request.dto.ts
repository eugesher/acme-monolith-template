import { IsEntityIdList } from '@acme-libs/http';

export class UserReassignRolesRequestDto {
  @IsEntityIdList({
    example: ['2', '3'],
    description: 'The ids of the roles the staff user keeps; an empty list clears them',
    maxItems: 20,
  })
  public roleIds: string[];
}
