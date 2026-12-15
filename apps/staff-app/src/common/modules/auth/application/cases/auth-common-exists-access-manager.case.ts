import { Inject, Injectable } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';

import {
  AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT,
  type IAuthCommonExistsAccessManagerRepositoryPort,
} from '../../outbound';

@Injectable()
export class AuthCommonExistsAccessManagerCase {
  constructor(
    @Inject(AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT)
    private readonly repository: IAuthCommonExistsAccessManagerRepositoryPort,
  ) {}

  public async execute(): Promise<boolean> {
    return await this.repository.existsActiveByPermission(PermissionCodeEnum.ACCESS_MANAGE);
  }
}
