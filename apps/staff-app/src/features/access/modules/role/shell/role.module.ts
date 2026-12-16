import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import { RoleCreateCase, RoleGetManyCase, RoleReassignPermissionsCase } from '../application';
import {
  RoleAccessCommonAdapter,
  RoleCreateRepository,
  RoleGetManyRepository,
  RoleReassignPermissionsRepository,
  RoleTransactionAdapter,
} from '../infrastructure';
import { RoleController } from './role.controller';

@Module({
  imports: [AuthCommonModule],
  controllers: [RoleController],
  providers: [
    RoleGetManyCase,
    RoleCreateCase,
    RoleReassignPermissionsCase,
    RoleGetManyRepository.PROVIDER,
    RoleCreateRepository.PROVIDER,
    RoleReassignPermissionsRepository.PROVIDER,
    RoleTransactionAdapter.PROVIDER,
    RoleAccessCommonAdapter.PROVIDER,
  ],
})
export class RoleModule {}
