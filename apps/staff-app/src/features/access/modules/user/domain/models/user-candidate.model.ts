import { UserStatusEnum } from '@acme-libs/kernel';
import { EmailValue } from '@acme-core/domain/email';

import { UserEmailInvalidException, UserPasswordTooWeakException } from '../errors';
import { UserRolesHelper } from '../helpers/user-roles.helper';
import type {
  IUserCandidateCreate,
  IUserCandidateInsertPayload,
  IUserCandidateUserRole,
  IUserRole,
} from '../types';

export class UserCandidateModel {
  private static readonly MIN_PASSWORD_LENGTH = 12;

  public get distinctRoleIds(): readonly string[] {
    return this._distinctRoleIds;
  }

  private constructor(
    private readonly email: EmailValue,
    private readonly passwordHash: string,
    private readonly _distinctRoleIds: readonly string[],
  ) {}

  public static assertPasswordStrength(password: string): void {
    if (password.length < UserCandidateModel.MIN_PASSWORD_LENGTH) {
      throw new UserPasswordTooWeakException(UserCandidateModel.MIN_PASSWORD_LENGTH);
    }
  }

  public static create(proposal: IUserCandidateCreate): UserCandidateModel {
    const { email, passwordHash, roleIds } = proposal;
    const userEmail = EmailValue.create(email);
    const distinctRoleIds = [...new Set(roleIds)];

    return new UserCandidateModel(userEmail, passwordHash, distinctRoleIds);
  }

  public assertEmail(): void {
    if (!this.email.isValid()) {
      throw new UserEmailInvalidException();
    }
  }

  public assertRoles(roles: readonly IUserRole[]): void {
    UserRolesHelper.assertRoles(this._distinctRoleIds, roles);
  }

  public toInsertPayload(): IUserCandidateInsertPayload {
    return {
      email: this.email.address,
      passwordHash: this.passwordHash,
      status: UserStatusEnum.ACTIVE,
    };
  }

  public createUserRoles(userId: string): IUserCandidateUserRole[] {
    return this._distinctRoleIds.map((roleId) => ({ userId, roleId }));
  }
}
