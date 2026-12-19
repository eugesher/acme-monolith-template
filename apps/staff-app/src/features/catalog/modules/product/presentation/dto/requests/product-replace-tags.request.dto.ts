import { IsEntityIdList } from '@acme-libs/http';

export class ProductReplaceTagsRequestDto {
  @IsEntityIdList({
    example: ['300', '301'],
    description: 'The ids of the tags the product keeps; an empty list clears them',
    maxItems: 20,
  })
  public tagIds: string[];
}
