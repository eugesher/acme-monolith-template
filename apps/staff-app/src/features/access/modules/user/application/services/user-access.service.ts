import { Inject, Injectable } from '@nestjs/common';

import { UserNotFoundException, type IUserReconstitute } from '../../domain';
import { USER_ACCESS_REPOSITORY_PORT, type IUserAccessRepositoryPort } from '../../outbound';
import type { IUserAccessLockCommand } from '../types';

@Injectable()
export class UserAccessService {
  constructor(
    @Inject(USER_ACCESS_REPOSITORY_PORT)
    private readonly repository: IUserAccessRepositoryPort,
  ) {}

  public async lock<TUser>(
    command: IUserAccessLockCommand,
    reconstitute: (record: IUserReconstitute) => TUser,
  ): Promise<TUser> {
    const { userId } = command;
    const userRecord = await this.repository.lockOne(userId);

    if (!userRecord) {
      throw new UserNotFoundException(userId);
    }

    return reconstitute(userRecord);
  }
}
