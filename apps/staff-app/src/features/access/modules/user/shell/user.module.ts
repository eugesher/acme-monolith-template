import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import {
  UserDisableCase,
  UserEnableCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import {
  UserAccessCommonAdapter,
  UserCredentialsLibAdapter,
  UserDisableRepository,
  UserEnableRepository,
  UserReassignRolesRepository,
  UserRegisterRepository,
  UserTransactionAdapter,
} from '../infrastructure';
import { UserController } from './user.controller';

@Module({
  imports: [AuthCommonModule],
  controllers: [UserController],
  providers: [
    UserRegisterCase,
    UserReassignRolesCase,
    UserDisableCase,
    UserEnableCase,
    UserDisableRepository.PROVIDER,
    UserEnableRepository.PROVIDER,
    UserReassignRolesRepository.PROVIDER,
    UserRegisterRepository.PROVIDER,
    UserCredentialsLibAdapter.PROVIDER,
    UserTransactionAdapter.PROVIDER,
    UserAccessCommonAdapter.PROVIDER,
  ],
})
export class UserModule {}
