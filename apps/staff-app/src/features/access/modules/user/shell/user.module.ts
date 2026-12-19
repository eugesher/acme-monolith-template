import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  UserAccessService,
  UserDisableCase,
  UserEnableCase,
  UserGetManyCase,
  UserGetOneCase,
  UserGetRolesCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import {
  UserAccessRepository,
  UserCredentialsLibAdapter,
  UserDisableRepository,
  UserEnableRepository,
  UserGetManyRepository,
  UserGetRolesRepository,
  UserIdentityCommonAdapter,
  UserReassignRolesRepository,
  UserRegisterRepository,
  UserTransactionAdapter,
} from '../infrastructure';
import { UserController } from './user.controller';

@Module({
  imports: [AuthCommonModule],
  controllers: [UserController],
  providers: [
    UserDisableCase,
    UserEnableCase,
    UserGetManyCase,
    UserGetOneCase,
    UserGetRolesCase,
    UserReassignRolesCase,
    UserRegisterCase,
    UserAccessService,
    UserAccessRepository.PROVIDER,
    UserDisableRepository.PROVIDER,
    UserEnableRepository.PROVIDER,
    UserGetManyRepository.PROVIDER,
    UserGetRolesRepository.PROVIDER,
    UserReassignRolesRepository.PROVIDER,
    UserRegisterRepository.PROVIDER,
    UserIdentityCommonAdapter.PROVIDER,
    UserCredentialsLibAdapter.PROVIDER,
    UserTransactionAdapter.PROVIDER,
  ],
})
export class UserModule {}
