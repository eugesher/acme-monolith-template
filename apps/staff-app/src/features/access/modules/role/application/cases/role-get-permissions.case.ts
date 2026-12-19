import { Injectable } from '@nestjs/common';

import { RoleGetPermissionsModel } from '../../domain';
import { RoleAccessService } from '../services/role-access.service';
import type { IRoleGetPermissionsCommand, IRolePermissionsView } from '../types';

@Injectable()
export class RoleGetPermissionsCase {
  constructor(private readonly accessService: RoleAccessService) {}

  public async execute(command: IRoleGetPermissionsCommand): Promise<IRolePermissionsView> {
    const { roleId } = command;
    const role = await this.accessService.load({ roleId }, RoleGetPermissionsModel.reconstitute);
    const { permissionCodes } = role.toSnapshot();

    return { data: permissionCodes };
  }
}
