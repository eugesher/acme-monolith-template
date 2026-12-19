import { Inject, Injectable } from '@nestjs/common';

import { UserGetRolesModel } from '../../domain';
import { USER_GET_ROLES_REPOSITORY_PORT, type IUserGetRolesRepositoryPort } from '../../outbound';
import { UserAccessService } from '../services/user-access.service';
import type { IUserGetRolesCommand, IUserRolesView } from '../types';

@Injectable()
export class UserGetRolesCase {
  constructor(
    private readonly accessService: UserAccessService,
    @Inject(USER_GET_ROLES_REPOSITORY_PORT)
    private readonly repository: IUserGetRolesRepositoryPort,
  ) {}

  public async execute(command: IUserGetRolesCommand): Promise<IUserRolesView> {
    const { userId } = command;

    await this.accessService.assertExists({ userId });

    const roles = await this.repository.findRoles(userId);
    const data = UserGetRolesModel.toViewData(roles);

    return { data };
  }
}
