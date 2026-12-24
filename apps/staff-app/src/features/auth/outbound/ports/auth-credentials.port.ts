import type { PortToken } from '@acme-libs/toolkit';

import type { IAuthCredentialsVerifyPasswordCommand } from '../types';

export interface IAuthCredentialsPort {
  issueAccessToken(userId: string): Promise<string>;
  verifyPassword(command: IAuthCredentialsVerifyPasswordCommand): Promise<boolean>;
}

export const AUTH_CREDENTIALS_PORT: PortToken<IAuthCredentialsPort> =
  Symbol('AUTH_CREDENTIALS_PORT');
