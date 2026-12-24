import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { UserNotFoundException } from '../../domain';
import type {
  IUserIdentityPort,
  IUserReadRepositoryPort,
  IUserRepositoryPort,
  IUserView,
} from '../../outbound';
import type { IUserReassignRolesCommand, IUserRolesView } from '../types';

export class UserReassignRolesCase {
  constructor(
    private readonly repository: IUserRepositoryPort,
    private readonly readRepository: IUserReadRepositoryPort,
    private readonly identity: IUserIdentityPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IUserReassignRolesCommand): Promise<IUserRolesView> {
    return await this.transaction.run(() => this.reassign(command));
  }

  private static userRolesOf(user: IUserView): { roleId: string }[] {
    return user.roleIds.map((roleId) => ({ roleId }));
  }

  private async reassign(command: IUserReassignRolesCommand): Promise<IUserRolesView> {
    const { userId, roleIds, actorId } = command;
    const user = await this.repository.lockOne(userId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const roles = await this.readRepository.findRoles(roleIds);
    const knownRoleIds = roles.map((role) => role.id);
    const isReassigned = user.reassignRoles({ roleIds, knownRoleIds });

    if (!isReassigned) {
      const userRoles = UserReassignRolesCase.userRolesOf(user.toSnapshot());

      this.logger.info({ id: userId, userRoles }, 'User roles reassign was a no-op');

      return { data: roles };
    }

    const storedUser = await this.repository.update(user);

    await this.identity.assertManages({ userId: actorId });

    const reassignedUser = storedUser.toSnapshot();

    this.transaction.afterCommit(() => this.announce(reassignedUser));

    return { data: roles };
  }

  private async announce(user: IUserView): Promise<void> {
    const userRoles = UserReassignRolesCase.userRolesOf(user);

    this.logger.info({ id: user.id, userRoles }, 'User roles reassigned');

    await Promise.resolve();
  }
}
