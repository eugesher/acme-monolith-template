import type {
  ILocalStorageTransactionalContextPort,
  ILocalStorageTransactionalHostPort,
} from '../../outbound';

export class LocalStorageTransactionalAfterCommitCase {
  constructor(
    private readonly context: ILocalStorageTransactionalContextPort,
    private readonly host: ILocalStorageTransactionalHostPort,
  ) {}

  public execute(hook: () => void | Promise<void>): void {
    const hooks = this.context.getHooks();

    if (!this.host.isActive() || !hooks) {
      throw new Error('afterCommit must be called inside TRANSACTION_PORT.run');
    }

    hooks.push(hook);
  }
}
