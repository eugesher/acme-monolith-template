import { UserStatusEnum } from '@acme-libs/kernel';

import { AuthUserInactiveException } from '../errors';
import type { IAuthLoginLoggerPayload, IAuthLoginReconstitute } from '../types';

export class AuthLoginModel {
  private constructor(
    public readonly id: string,
    public readonly passwordHash: string,
    private readonly status: UserStatusEnum,
  ) {}

  public static reconstitute(record: IAuthLoginReconstitute): AuthLoginModel {
    const { id, passwordHash, status } = record;

    return new AuthLoginModel(id, passwordHash, status);
  }

  public assertActive(): void {
    if (this.status !== UserStatusEnum.ACTIVE) {
      throw new AuthUserInactiveException(this.id);
    }
  }

  public toLoggerPayload(): IAuthLoginLoggerPayload {
    return { id: this.id };
  }
}
