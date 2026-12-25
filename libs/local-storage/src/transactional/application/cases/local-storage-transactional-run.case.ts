import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type {
  ILocalStorageTransactionalContextPort,
  ILocalStorageTransactionalHostPort,
} from '../../outbound';

export class LocalStorageTransactionalRunCase {
  constructor(
    private readonly context: ILocalStorageTransactionalContextPort,
    private readonly host: ILocalStorageTransactionalHostPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute<T>(work: () => Promise<T>): Promise<T> {
    if (this.host.isActive()) {
      return await this.host.withTransaction(work);
    }

    return await this.context.run(() => this.runOutermost(work));
  }

  private async runOutermost<T>(work: () => Promise<T>): Promise<T> {
    const hooks: (() => void | Promise<void>)[] = [];

    this.context.setHooks(hooks);

    const workResult = await this.host.withTransaction(work);

    for (const hook of hooks) {
      await this.runHook(hook);
    }

    return workResult;
  }

  private async runHook(hook: () => void | Promise<void>): Promise<void> {
    try {
      await hook();
    } catch (error) {
      this.logger.error({ err: error }, 'After-commit hook failed');
    }
  }
}
