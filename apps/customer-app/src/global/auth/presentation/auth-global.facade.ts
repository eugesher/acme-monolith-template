import { Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthAccessTokenCommand,
  IAuthCurrentUserView,
  IAuthUserValidatorPort,
} from '@acme-libs/contracts/auth';

import { AuthGlobalFindCurrentUserCase } from '../application';

@Injectable()
export class AuthGlobalFacade implements IAuthUserValidatorPort {
  constructor(private readonly findCurrentUserCase: AuthGlobalFindCurrentUserCase) {}

  public async findCurrentUser(
    command: IAuthAccessTokenCommand,
  ): Promise<Nullable<IAuthCurrentUserView>> {
    return await this.findCurrentUserCase.execute(command);
  }
}
