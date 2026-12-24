import { Entity } from '@acme-libs/domain';
import { AccountStatusEnum, EmailValue } from '@acme-core/domain/account';

import { AuthEmailInvalidException } from '../errors';
import type {
  ICustomerCandidate,
  ICustomerCandidateInit,
  ICustomerReconstitute,
  ICustomerSnapshot,
} from '../types';

export class CustomerAggregate extends Entity {
  public readonly passwordHash: string;

  private readonly email: string;
  private readonly status: AccountStatusEnum;
  private readonly createdAt: Date;

  public get isActive(): boolean {
    return this.status === AccountStatusEnum.ACTIVE;
  }

  private constructor(record: ICustomerReconstitute) {
    const { id, email, passwordHash, status, createdAt } = record;

    super(id);

    this.passwordHash = passwordHash;
    this.email = email;
    this.status = status;
    this.createdAt = createdAt;
  }

  public static initCandidate(proposal: ICustomerCandidateInit): ICustomerCandidate {
    const { email, passwordHash } = proposal;
    const customerEmail = EmailValue.create(email);

    if (!customerEmail) {
      throw new AuthEmailInvalidException();
    }

    return { email: customerEmail.address, passwordHash, status: AccountStatusEnum.ACTIVE };
  }

  public static reconstitute(record: ICustomerReconstitute): CustomerAggregate {
    return new CustomerAggregate(record);
  }

  public toSnapshot(): ICustomerSnapshot {
    const { id, email, status, createdAt } = this;

    return { id, email, status, createdAt: createdAt.toISOString() };
  }
}
