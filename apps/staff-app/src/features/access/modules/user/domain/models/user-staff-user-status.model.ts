import type { UserStatusEnum } from '@acme-libs/kernel';

import { UserSelfDisableException } from '../errors';
import type {
  IUserStaffUserStatusCreate,
  IUserStaffUserStatusLoggerPayload,
  IUserStaffUserStatusSnapshot,
  IUserStaffUserStatusUpdatePayload,
} from '../types';

export class UserStaffUserStatusModel {
  private constructor(
    private readonly userId: string,
    private readonly status: UserStatusEnum,
  ) {}

  public static create(proposal: IUserStaffUserStatusCreate): UserStaffUserStatusModel {
    const { userId, status } = proposal;

    return new UserStaffUserStatusModel(userId, status);
  }

  public assertNotSelf(actorId: string): void {
    if (this.userId === actorId) {
      throw new UserSelfDisableException();
    }
  }

  public toUpdatePayload(): IUserStaffUserStatusUpdatePayload {
    return { id: this.userId, status: this.status };
  }

  public toLoggerPayload(): IUserStaffUserStatusLoggerPayload {
    return { id: this.userId };
  }

  public toSnapshot(): IUserStaffUserStatusSnapshot {
    return { id: this.userId, status: this.status };
  }
}
