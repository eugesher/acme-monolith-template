import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsEnum } from 'class-validator';

import type { IEnumListOptions } from './enum-list.options';

export const IsEnumList = <TValue extends string>(
  enumObject: Record<string, TValue>,
  options: IEnumListOptions<TValue>,
): PropertyDecorator => {
  const { example, description, maxItems } = options;

  return applyDecorators(
    IsEnum(enumObject, { each: true }),
    ArrayMaxSize(maxItems),
    IsArray(),
    ApiProperty({ enum: enumObject, isArray: true, example, description, maxItems }),
  );
};
