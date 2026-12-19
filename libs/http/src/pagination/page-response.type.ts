import { ApiProperty } from '@nestjs/swagger';
import type { Type } from '@nestjs/common';

import type { IPage } from '@acme-libs/toolkit';

export const PageResponseType = <TItem>(item: Type<TItem>): Type<IPage<TItem>> => {
  class PageResponseDto implements IPage<TItem> {
    @ApiProperty({ readOnly: true, type: 'integer', example: 1, description: 'The page answered' })
    public page: number;

    @ApiProperty({
      readOnly: true,
      type: 'integer',
      example: 20,
      description: 'The most items a page holds',
    })
    public limit: number;

    @ApiProperty({
      readOnly: true,
      type: 'integer',
      example: 20,
      description: 'The items on this page',
    })
    public count: number;

    @ApiProperty({
      readOnly: true,
      type: 'integer',
      example: 3,
      description: 'The pages there are',
    })
    public pageCount: number;

    @ApiProperty({
      readOnly: true,
      type: 'integer',
      example: 42,
      description: 'The items on every page together',
    })
    public total: number;

    @ApiProperty({ readOnly: true, type: [item] })
    public data: readonly TItem[];
  }

  return PageResponseDto;
};
