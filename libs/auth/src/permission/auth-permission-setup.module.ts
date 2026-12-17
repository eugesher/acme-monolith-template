import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { AuthPermissionGuard } from './auth-permission.guard';

@Module({
  providers: [{ provide: APP_GUARD, useClass: AuthPermissionGuard }],
})
export class AuthPermissionSetupModule {}
