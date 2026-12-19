import { Inject, Injectable } from '@nestjs/common';

import { UserNotFoundException } from '../../domain';
import {
  USER_ACCESS_REPOSITORY_PORT,
  type IUserAccessRecord,
  type IUserAccessRepositoryPort,
} from '../../outbound';
import type { IUserAccessLoadCommand, IUserAccessLockCommand } from '../types';

@Injectable()
export class UserAccessService {
  constructor(
    @Inject(USER_ACCESS_REPOSITORY_PORT)
    private readonly repository: IUserAccessRepositoryPort,
  ) {}

  public async load<TUser>(
    command: IUserAccessLoadCommand,
    reconstitute: (record: IUserAccessRecord) => TUser,
  ): Promise<TUser> {
    const { userId } = command;
    const userRecord = await this.repository.findOne(userId);

    return reconstitute(this.assertFound(userId, userRecord));
  }

  public async assertExists(command: IUserAccessLoadCommand): Promise<void> {
    const { userId } = command;
    const userRecord = await this.repository.findOne(userId);

    this.assertFound(userId, userRecord);
  }

  public async lock<TUser>(
    command: IUserAccessLockCommand,
    reconstitute: (record: IUserAccessRecord) => TUser,
  ): Promise<TUser> {
    const { userId } = command;
    const userRecord = await this.repository.lockOne(userId);

    return reconstitute(this.assertFound(userId, userRecord));
  }

  private assertFound(userId: string, userRecord: IUserAccessRecord | null): IUserAccessRecord {
    if (!userRecord) {
      throw new UserNotFoundException(userId);
    }

    return userRecord;
  }
}
