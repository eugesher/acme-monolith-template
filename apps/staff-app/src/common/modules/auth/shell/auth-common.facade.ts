import { Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthCommonFindSubjectCommand,
  IAuthCommonPort,
  IAuthCommonSubjectView,
} from '@acme-staff/contracts/auth';

import {
  AuthCommonExistsAccessManagerCase,
  AuthCommonFindSubjectCase,
  AuthCommonLockAccessCase,
} from '../application';

@Injectable()
export class AuthCommonFacade implements IAuthCommonPort {
  constructor(
    private readonly findSubjectCase: AuthCommonFindSubjectCase,
    private readonly lockAccessCase: AuthCommonLockAccessCase,
    private readonly existsAccessManagerCase: AuthCommonExistsAccessManagerCase,
  ) {}

  public async findSubject(
    command: IAuthCommonFindSubjectCommand,
  ): Promise<Nullable<IAuthCommonSubjectView>> {
    return await this.findSubjectCase.execute(command);
  }

  public async lockAccess(): Promise<void> {
    await this.lockAccessCase.execute();
  }

  public async existsAccessManager(): Promise<boolean> {
    return await this.existsAccessManagerCase.execute();
  }
}
