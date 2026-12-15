import { Module } from '@nestjs/common';

import { AuthCommonModule } from '@acme-staff/common/modules';

import { UserReassignRolesCase, UserRegisterCase } from '../application';
import {
  UserAccessCommonAdapter,
  UserCredentialsLibAdapter,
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
    UserReassignRolesRepository.PROVIDER,
    UserRegisterRepository.PROVIDER,
    UserCredentialsLibAdapter.PROVIDER,
    UserTransactionAdapter.PROVIDER,
    UserAccessCommonAdapter.PROVIDER,
  ],
})
export class UserModule {}
