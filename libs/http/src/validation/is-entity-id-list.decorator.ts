import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray } from 'class-validator';

import { IsEntityId } from './is-entity-id.decorator';
import type { IEntityIdListOptions } from './entity-id-list.options';

export const IsEntityIdList = (options: IEntityIdListOptions): PropertyDecorator => {
  const { example, description, maxItems } = options;

  return applyDecorators(
    ArrayMaxSize(maxItems),
    IsArray(),
    IsEntityId({ example, description, each: true }),
    ApiProperty({ maxItems }),
  );
};
