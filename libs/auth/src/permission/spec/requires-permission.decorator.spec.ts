import { Controller, Get } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AuthMetadataKeyEnum, PermissionCodeEnum } from '@acme-libs/kernel';

import { RequiresPermission } from '../requires-permission.decorator';

describe('RequiresPermission', () => {
  @Controller('items')
  class ItemController {
    @Get()
    @RequiresPermission(PermissionCodeEnum.PRODUCT_READ)
    public getMany(): object {
      return {};
    }
  }

  const handler = Object.getOwnPropertyDescriptor(ItemController.prototype, 'getMany')?.value as (
    ...args: never[]
  ) => unknown;

  it('marks the route with the permission the guard checks', () => {
    const permission = new Reflector().get<unknown>(AuthMetadataKeyEnum.PERMISSION, handler);

    expect(permission).toBe('product:read');
  });

  it('names the permission in the API reference', () => {
    const extensions: unknown = Reflect.getMetadata('swagger/apiExtension', handler);

    expect(extensions).toEqual({ 'x-permission': 'product:read' });
  });
});
