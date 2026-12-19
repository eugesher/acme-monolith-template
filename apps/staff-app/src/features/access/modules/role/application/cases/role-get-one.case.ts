import { Injectable } from '@nestjs/common';

import { RoleGetOneModel } from '../../domain';
import { RoleAccessService } from '../services/role-access.service';
import type { IRoleGetOneCommand, IRoleView } from '../types';

@Injectable()
export class RoleGetOneCase {
  constructor(private readonly accessService: RoleAccessService) {}

  public async execute(command: IRoleGetOneCommand): Promise<IRoleView> {
    const { roleId } = command;
    const role = await this.accessService.load({ roleId }, RoleGetOneModel.reconstitute);

    return role.toSnapshot();
  }
}
