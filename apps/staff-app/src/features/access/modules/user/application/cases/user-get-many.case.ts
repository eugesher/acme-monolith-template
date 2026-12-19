import { Inject, Injectable } from '@nestjs/common';

import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import { UserGetManyModel } from '../../domain';
import { USER_GET_MANY_REPOSITORY_PORT, type IUserGetManyRepositoryPort } from '../../outbound';
import type { IUserGetManyCommand, IUserView } from '../types';

@Injectable()
export class UserGetManyCase {
  constructor(
    @Inject(USER_GET_MANY_REPOSITORY_PORT)
    private readonly repository: IUserGetManyRepositoryPort,
  ) {}

  public async execute(command: IUserGetManyCommand): Promise<IPage<IUserView>> {
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [users, total] = await this.repository.list({ limit, offset });
    const userIds = users.map((user) => user.id);
    const userRoles = await this.repository.findUserRoles(userIds);
    const data = UserGetManyModel.toViewData({ users, userRoles });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
