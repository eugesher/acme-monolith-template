import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  RoleCreateCase,
  RoleGetManyCase,
  RoleGetOneCase,
  RoleGetPermissionsCase,
  RoleReassignPermissionsCase,
} from '../application';
import { RoleIdentityCommonAdapter, RoleReadRepository, RoleRepository } from '../infrastructure';
import { ROLE_IDENTITY_PORT, ROLE_READ_REPOSITORY_PORT, ROLE_REPOSITORY_PORT } from '../outbound';
import { RoleController } from '../presentation';

@Module({
  imports: [AuthCommonModule],
  controllers: [RoleController],
  providers: [
    ApplicationProviderHelper.create(RoleCreateCase, [
      ROLE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(RoleGetManyCase, [ROLE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(RoleGetOneCase, [ROLE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(RoleGetPermissionsCase, [ROLE_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(RoleReassignPermissionsCase, [
      ROLE_REPOSITORY_PORT,
      ROLE_IDENTITY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    RoleReadRepository.PROVIDER,
    RoleRepository.PROVIDER,
    RoleIdentityCommonAdapter.PROVIDER,
  ],
})
export class RoleModule {}
