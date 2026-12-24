import { Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthCommonAssertManagesCommand,
  IAuthCommonFindIdentityCommand,
  IAuthCommonIdentityView,
  IAuthCommonPort,
} from '@acme-staff/contracts/auth';

import { AuthCommonAssertManagesCase, AuthCommonFindIdentityCase } from '../application';

@Injectable()
export class AuthCommonFacade implements IAuthCommonPort {
  constructor(
    private readonly assertManagesCase: AuthCommonAssertManagesCase,
    private readonly findIdentityCase: AuthCommonFindIdentityCase,
  ) {}

  public async assertManages(command: IAuthCommonAssertManagesCommand): Promise<void> {
    await this.assertManagesCase.execute(command);
  }

  public async findIdentity(
    command: IAuthCommonFindIdentityCommand,
  ): Promise<Nullable<IAuthCommonIdentityView>> {
    return await this.findIdentityCase.execute(command);
  }
}
