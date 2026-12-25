import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthAccessTokenCommand, IAuthCurrentUserView } from '../types';

export interface IAuthUserValidatorPort {
  findCurrentUser(command: IAuthAccessTokenCommand): Promise<Nullable<IAuthCurrentUserView>>;
}

export const AUTH_USER_VALIDATOR_PORT: PortToken<IAuthUserValidatorPort> = Symbol(
  'AUTH_USER_VALIDATOR_PORT',
);
