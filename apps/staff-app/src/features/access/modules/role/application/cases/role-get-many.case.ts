import { Inject, Injectable } from '@nestjs/common';

import { RoleGetManyModel } from '../../domain';
import { ROLE_GET_MANY_REPOSITORY_PORT, type IRoleGetManyRepositoryPort } from '../../outbound';
import type { IRoleGetManyView } from '../types';

@Injectable()
export class RoleGetManyCase {
  constructor(
    @Inject(ROLE_GET_MANY_REPOSITORY_PORT)
    private readonly repository: IRoleGetManyRepositoryPort,
  ) {}

  public async execute(): Promise<IRoleGetManyView> {
    const records = await this.repository.list();
    const data = RoleGetManyModel.toViewData(records);

    return { data };
  }
}
