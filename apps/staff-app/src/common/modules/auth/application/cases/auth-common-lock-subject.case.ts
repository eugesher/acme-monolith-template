import { Inject, Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type {
  IAuthCommonLockSubjectCommand,
  IAuthCommonSubjectView,
} from '@acme-staff/contracts/auth';

import { AuthCommonSubjectModel } from '../../domain';
import {
  AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT,
  type IAuthCommonLockSubjectRepositoryPort,
} from '../../outbound';

@Injectable()
export class AuthCommonLockSubjectCase {
  constructor(
    @Inject(AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT)
    private readonly repository: IAuthCommonLockSubjectRepositoryPort,
  ) {}

  public async execute(
    command: IAuthCommonLockSubjectCommand,
  ): Promise<Nullable<IAuthCommonSubjectView>> {
    const { userId } = command;
    const userRecord = await this.repository.lockActiveOne(userId);

    if (!userRecord) {
      return null;
    }

    const subject = AuthCommonSubjectModel.reconstitute(userRecord);

    return subject.toSnapshot();
  }
}
