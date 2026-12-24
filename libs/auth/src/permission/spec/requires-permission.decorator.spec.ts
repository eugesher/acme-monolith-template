import { Controller, Get } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AuthMetadataKeyEnum } from '@acme-libs/kernel';

import { RequiresPermission } from '../requires-permission.decorator';

describe('RequiresPermission', () => {
  @Controller('items')
  class ItemController {
    @Get()
    @RequiresPermission<'item:read'>('item:read')
    public getMany(): object {
      return {};
    }
  }

  const handler = Object.getOwnPropertyDescriptor(ItemController.prototype, 'getMany')?.value as (
    ...args: never[]
  ) => unknown;

  it('marks the route with the permission the guard checks', () => {
    const permission = new Reflector().get<unknown>(AuthMetadataKeyEnum.PERMISSION, handler);

    expect(permission).toBe('item:read');
  });

  it('names the permission in the API reference', () => {
    const extensions: unknown = Reflect.getMetadata('swagger/apiExtension', handler);

    expect(extensions).toEqual({ 'x-permission': 'item:read' });
  });
});
