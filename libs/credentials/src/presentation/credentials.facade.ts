import { Inject, Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  ICredentialsPort,
  ICredentialsSignAccessTokenCommand,
  ICredentialsVerifyAccessTokenView,
  ICredentialsVerifyPasswordCommand,
} from '@acme-libs/contracts/credentials';

import {
  CREDENTIALS_ACCESS_TOKEN_PORT,
  CREDENTIALS_PASSWORD_HASHER_PORT,
  type ICredentialsAccessTokenPort,
  type ICredentialsPasswordHasherPort,
} from '../outbound';

@Injectable()
export class CredentialsFacade implements ICredentialsPort {
  constructor(
    @Inject(CREDENTIALS_ACCESS_TOKEN_PORT)
    private readonly accessToken: ICredentialsAccessTokenPort,
    @Inject(CREDENTIALS_PASSWORD_HASHER_PORT)
    private readonly passwordHasher: ICredentialsPasswordHasherPort,
  ) {}

  public async signAccessToken(command: ICredentialsSignAccessTokenCommand): Promise<string> {
    return await this.accessToken.sign(command);
  }

  public async verifyAccessToken(
    token: string,
  ): Promise<Nullable<ICredentialsVerifyAccessTokenView>> {
    return await this.accessToken.verify(token);
  }

  public async hashPassword(password: string): Promise<string> {
    return await this.passwordHasher.hash(password);
  }

  public async verifyPassword(command: ICredentialsVerifyPasswordCommand): Promise<boolean> {
    return await this.passwordHasher.verify(command);
  }
}
