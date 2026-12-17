import type {
  IAuthRegisterLedgerPayload,
  IAuthRegisterLoggerPayload,
  IAuthRegisterReconstitute,
  IAuthRegisterSnapshot,
} from '../types';

export class AuthRegisterModel {
  private constructor(
    private readonly id: string,
    private readonly email: string,
    private readonly createdAt: Date,
  ) {}

  public static reconstitute(record: IAuthRegisterReconstitute): AuthRegisterModel {
    const { id, email, createdAt } = record;

    return new AuthRegisterModel(id, email, createdAt);
  }

  public toLoggerPayload(): IAuthRegisterLoggerPayload {
    return { id: this.id };
  }

  public toLedgerPayload(): IAuthRegisterLedgerPayload {
    return { subjectId: this.id, actorId: this.id, occurredAt: this.createdAt.toISOString() };
  }

  public toSnapshot(): IAuthRegisterSnapshot {
    return { id: this.id, email: this.email };
  }
}
