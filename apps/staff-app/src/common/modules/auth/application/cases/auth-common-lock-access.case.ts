import { Inject, Injectable } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';

import {
  AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT,
  type IAuthCommonLockAccessRepositoryPort,
} from '../../outbound';

@Injectable()
export class AuthCommonLockAccessCase {
  constructor(
    @Inject(AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT)
    private readonly repository: IAuthCommonLockAccessRepositoryPort,
  ) {}

  public async execute(): Promise<void> {
    await this.repository.lockByCode(PermissionCodeEnum.ACCESS_MANAGE);
  }
}
