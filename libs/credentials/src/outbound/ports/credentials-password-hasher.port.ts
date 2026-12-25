import type { PortToken } from '@acme-libs/toolkit';
import type { ICredentialsVerifyPasswordCommand } from '@acme-libs/contracts/credentials';

export interface ICredentialsPasswordHasherPort {
  hash(password: string): Promise<string>;
  verify(command: ICredentialsVerifyPasswordCommand): Promise<boolean>;
}

export const CREDENTIALS_PASSWORD_HASHER_PORT: PortToken<ICredentialsPasswordHasherPort> = Symbol(
  'CREDENTIALS_PASSWORD_HASHER_PORT',
);
