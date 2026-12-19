import { Inject, Injectable } from '@nestjs/common';

import { RoleNotFoundException } from '../../domain';
import {
  ROLE_ACCESS_REPOSITORY_PORT,
  type IRoleAccessRecord,
  type IRoleAccessRepositoryPort,
} from '../../outbound';
import type { IRoleAccessLoadCommand } from '../types';

@Injectable()
export class RoleAccessService {
  constructor(
    @Inject(ROLE_ACCESS_REPOSITORY_PORT)
    private readonly repository: IRoleAccessRepositoryPort,
  ) {}

  public async load<TRole>(
    command: IRoleAccessLoadCommand,
    reconstitute: (record: IRoleAccessRecord) => TRole,
  ): Promise<TRole> {
    const { roleId } = command;
    const roleRecord = await this.repository.findOne(roleId);

    if (!roleRecord) {
      throw new RoleNotFoundException(roleId);
    }

    return reconstitute(roleRecord);
  }
}
