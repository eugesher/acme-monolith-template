import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthCommonFindIdentityCommand,
  IAuthCommonIdentityView,
} from '@acme-staff/contracts/auth';

import { AuthAccessPolicy } from '../../domain';
import type { IAuthCommonReadRepositoryPort } from '../../outbound';

export class AuthCommonFindIdentityCase {
  constructor(private readonly readRepository: IAuthCommonReadRepositoryPort) {}

  public async execute(
    command: IAuthCommonFindIdentityCommand,
  ): Promise<Nullable<IAuthCommonIdentityView>> {
    const { userId } = command;
    const user = await this.readRepository.findActiveOne(userId);

    if (!user) {
      return null;
    }

    const { id, email, roles } = user;

    return {
      id,
      email,
      roles: roles.map((role) => ({ id: role.id, name: role.name })),
      permissionCodes: AuthAccessPolicy.permissionCodesOf(roles),
    };
  }
}
