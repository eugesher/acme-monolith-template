import { Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthCommonFindSubjectCommand,
  IAuthCommonLockSubjectCommand,
  IAuthCommonPort,
  IAuthCommonSubjectView,
} from '@acme-staff/contracts/auth';

import { AuthCommonFindSubjectCase, AuthCommonLockSubjectCase } from '../application';

@Injectable()
export class AuthCommonFacade implements IAuthCommonPort {
  constructor(
    private readonly findSubjectCase: AuthCommonFindSubjectCase,
    private readonly lockSubjectCase: AuthCommonLockSubjectCase,
  ) {}

  public async findSubject(
    command: IAuthCommonFindSubjectCommand,
  ): Promise<Nullable<IAuthCommonSubjectView>> {
    return await this.findSubjectCase.execute(command);
  }

  public async lockSubject(
    command: IAuthCommonLockSubjectCommand,
  ): Promise<Nullable<IAuthCommonSubjectView>> {
    return await this.lockSubjectCase.execute(command);
  }
}
