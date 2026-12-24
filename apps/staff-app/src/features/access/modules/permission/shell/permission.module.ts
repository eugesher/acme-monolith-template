import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';

import { PermissionGetManyCase } from '../application';
import { PermissionController } from '../presentation';

@Module({
  controllers: [PermissionController],
  providers: [ApplicationProviderHelper.create(PermissionGetManyCase, [])],
})
export class PermissionModule {}
