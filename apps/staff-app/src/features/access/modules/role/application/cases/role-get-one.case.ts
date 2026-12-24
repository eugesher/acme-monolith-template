import { RoleNotFoundException } from '../../domain';
import type { IRoleReadRepositoryPort, IRoleView } from '../../outbound';
import type { IRoleGetOneCommand } from '../types';

export class RoleGetOneCase {
  constructor(private readonly readRepository: IRoleReadRepositoryPort) {}

  public async execute(command: IRoleGetOneCommand): Promise<IRoleView> {
    const { roleId } = command;
    const role = await this.readRepository.findOne(roleId);

    if (!role) {
      throw new RoleNotFoundException(roleId);
    }

    return role;
  }
}
