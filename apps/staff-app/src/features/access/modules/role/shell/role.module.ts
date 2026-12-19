import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  RoleAccessService,
  RoleCreateCase,
  RoleGetManyCase,
  RoleGetOneCase,
  RoleGetPermissionsCase,
  RoleReassignPermissionsCase,
} from '../application';
import {
  RoleAccessRepository,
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
    RoleGetOneCase,
    RoleGetPermissionsCase,
    RoleReassignPermissionsCase,
    RoleAccessService,
    RoleAccessRepository.PROVIDER,
    RoleCreateRepository.PROVIDER,
    RoleGetManyRepository.PROVIDER,
    RoleReassignPermissionsRepository.PROVIDER,
    RoleIdentityCommonAdapter.PROVIDER,
    RoleTransactionAdapter.PROVIDER,
  ],
})
export class RoleModule {}
