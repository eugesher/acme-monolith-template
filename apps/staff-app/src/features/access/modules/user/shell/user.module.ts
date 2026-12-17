import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  UserAccessService,
  UserDisableCase,
  UserEnableCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import {
  UserAccessRepository,
  UserCredentialsLibAdapter,
  UserDisableRepository,
  UserEnableRepository,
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
    UserReassignRolesCase,
    UserRegisterCase,
    UserAccessService,
    UserAccessRepository.PROVIDER,
    UserDisableRepository.PROVIDER,
    UserEnableRepository.PROVIDER,
    UserReassignRolesRepository.PROVIDER,
    UserRegisterRepository.PROVIDER,
    UserIdentityCommonAdapter.PROVIDER,
    UserCredentialsLibAdapter.PROVIDER,
    UserTransactionAdapter.PROVIDER,
  ],
})
export class UserModule {}
