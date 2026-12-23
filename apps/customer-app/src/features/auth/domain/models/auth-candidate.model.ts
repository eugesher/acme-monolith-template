import { UserStatusEnum } from '@acme-libs/kernel';
import { EmailValue } from '@acme-core/domain/email';

import { AuthEmailInvalidException, AuthPasswordTooWeakException } from '../errors';
import type { IAuthCandidateCreate, IAuthCandidateInsertPayload } from '../types';

export class AuthCandidateModel {
  private static readonly MIN_PASSWORD_LENGTH = 12;

  private constructor(
    private readonly email: EmailValue,
    private readonly passwordHash: string,
  ) {}

  public static assertPasswordStrength(password: string): void {
    if (password.length < AuthCandidateModel.MIN_PASSWORD_LENGTH) {
      throw new AuthPasswordTooWeakException(AuthCandidateModel.MIN_PASSWORD_LENGTH);
    }
  }

  public static create(proposal: IAuthCandidateCreate): AuthCandidateModel {
    const { email, passwordHash } = proposal;
    const customerEmail = EmailValue.create(email);

    return new AuthCandidateModel(customerEmail, passwordHash);
  }

  public assertEmail(): void {
    if (!this.email.isValid()) {
      throw new AuthEmailInvalidException();
    }
  }

  public toInsertPayload(): IAuthCandidateInsertPayload {
    return {
      email: this.email.address,
      passwordHash: this.passwordHash,
      status: UserStatusEnum.ACTIVE,
    };
  }
}
