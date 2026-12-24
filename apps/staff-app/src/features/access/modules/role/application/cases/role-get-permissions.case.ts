import { RoleNotFoundException } from '../../domain';
import type { IRoleReadRepositoryPort } from '../../outbound';
import type { IRoleGetPermissionsCommand, IRolePermissionsView } from '../types';

export class RoleGetPermissionsCase {
  constructor(private readonly readRepository: IRoleReadRepositoryPort) {}

  public async execute(command: IRoleGetPermissionsCommand): Promise<IRolePermissionsView> {
    const { roleId } = command;
    const role = await this.readRepository.findOne(roleId);

    if (!role) {
      throw new RoleNotFoundException(roleId);
    }

    return { data: role.permissionCodes };
  }
}
