import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { RoleAggregate, RoleNameTakenException, type IRoleCandidate } from '../../domain';
import type { IRoleRepositoryPort, IRoleView } from '../../outbound';
import type { IRoleCreateCommand } from '../types';

export class RoleCreateCase {
  constructor(
    private readonly repository: IRoleRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IRoleCreateCommand): Promise<IRoleView> {
    const candidate = RoleAggregate.initCandidate(command);

    return await this.transaction.run(() => this.create(candidate));
  }

  private async create(candidate: IRoleCandidate): Promise<IRoleView> {
    const createdRole = await this.repository.insert(candidate);

    if (!createdRole) {
      throw new RoleNameTakenException(candidate.name);
    }

    const role = createdRole.toSnapshot();

    this.transaction.afterCommit(() => this.announce(role));

    return role;
  }

  private async announce(role: IRoleView): Promise<void> {
    this.logger.info({ id: role.id }, 'Role created');

    await Promise.resolve();
  }
}
