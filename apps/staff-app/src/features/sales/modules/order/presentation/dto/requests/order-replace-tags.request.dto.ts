import { IsEntityIdList } from '@acme-libs/http';

export class OrderReplaceTagsRequestDto {
  @IsEntityIdList({
    example: ['302'],
    description: 'The ids of the tags the order keeps; an empty list clears them',
    maxItems: 20,
  })
  public tagIds: string[];
}
