import type { Nullable, PortToken } from '@acme-libs/toolkit';

export interface IAuthGlobalCredentialsPort {
  verifyAccessToken(token: string): Promise<Nullable<string>>;
}

export const AUTH_GLOBAL_CREDENTIALS_PORT: PortToken<IAuthGlobalCredentialsPort> = Symbol(
  'AUTH_GLOBAL_CREDENTIALS_PORT',
);
