import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { CREDENTIALS_PORT } from '@acme-libs/contracts/credentials';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  UserDisableCase,
  UserEnableCase,
  UserGetManyCase,
  UserGetOneCase,
  UserGetRolesCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import { UserIdentityCommonAdapter, UserReadRepository, UserRepository } from '../infrastructure';
import { USER_IDENTITY_PORT, USER_READ_REPOSITORY_PORT, USER_REPOSITORY_PORT } from '../outbound';
import { UserController } from '../presentation';

@Module({
  imports: [AuthCommonModule],
  controllers: [UserController],
  providers: [
    ApplicationProviderHelper.create(UserDisableCase, [
      USER_REPOSITORY_PORT,
      USER_IDENTITY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(UserEnableCase, [
      USER_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(UserGetManyCase, [USER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(UserGetOneCase, [USER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(UserGetRolesCase, [USER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(UserReassignRolesCase, [
      USER_REPOSITORY_PORT,
      USER_READ_REPOSITORY_PORT,
      USER_IDENTITY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(UserRegisterCase, [
      USER_REPOSITORY_PORT,
      USER_READ_REPOSITORY_PORT,
      CREDENTIALS_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    UserReadRepository.PROVIDER,
    UserRepository.PROVIDER,
    UserIdentityCommonAdapter.PROVIDER,
  ],
})
export class UserModule {}
