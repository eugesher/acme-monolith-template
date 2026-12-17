import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import { RoleCreateCase, RoleGetManyCase, RoleReassignPermissionsCase } from '../application';
import {
  RoleCreateRepository,
  RoleGetManyRepository,
  RoleIdentityCommonAdapter,
  RoleReassignPermissionsRepository,
  RoleTransactionAdapter,
} from '../infrastructure';
import { RoleController } from './role.controller';

@Module({
  imports: [AuthCommonModule],
  controllers: [RoleController],
  providers: [
    RoleCreateCase,
    RoleGetManyCase,
    RoleReassignPermissionsCase,
    RoleCreateRepository.PROVIDER,
    RoleGetManyRepository.PROVIDER,
    RoleReassignPermissionsRepository.PROVIDER,
    RoleIdentityCommonAdapter.PROVIDER,
    RoleTransactionAdapter.PROVIDER,
  ],
})
export class RoleModule {}
