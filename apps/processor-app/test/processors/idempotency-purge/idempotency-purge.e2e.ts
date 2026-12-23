import { E2EFaultHelper } from '@acme-libs/testing';

import { IdempotencyPurgeE2EExpected } from './idempotency-purge.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class IdempotencyPurgeE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): IdempotencyPurgeE2E {
    return new IdempotencyPurgeE2E(ctx);
  }

  public onApplicationBootstrap(): void {
    describe('start of the app', () => {
      it('should register one job scheduler of the purge every five minutes', async () => {
        const idempotencyPurgeQueueJobSchedulers =
          await this.ctx.idempotencyPurgeQueue.getJobSchedulers();

        expect({
          state: {
            idempotencyPurgeQueueJobSchedulers: idempotencyPurgeQueueJobSchedulers.map(
              ({ key, pattern }) => ({ key, pattern }),
            ),
          },
        }).toEqual(IdempotencyPurgeE2EExpected.ON_APPLICATION_BOOTSTRAP_PURGE_SCHEDULER);
      });
    });
  }

  public process(): void {
    describe('queue idempotency-purge', () => {
      it('should purge the keys older than the TTL and keep the fresh ones', async () => {
        await this.ctx.dataSource.query(
          `INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at)
           VALUES ('customer:101', 'e2e-purge-expired', REPEAT('a', 64), 'completed', NULL, '2026-01-01 00:00:00'),
                  ('customer:101', 'e2e-purge-fresh', REPEAT('b', 64), 'completed', NULL, CURRENT_TIMESTAMP)`,
        );

        const arrangedState = await this.ctx.readState();

        await this.ctx.idempotencyPurgeQueue.add('idempotency-purge', {});
        await this.ctx.waitFor('the expired key to be purged', async () => {
          const [{ expired }] = await this.ctx.dataSource.query(
            'SELECT COUNT(*) AS expired FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-purge-expired'],
          );

          return Number(expired) === 0;
        });
        await this.waitForRun();

        const changed = await this.ctx.changedSince(arrangedState);
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT idempotency_key, status FROM idempotency_key WHERE idempotency_key LIKE ? ORDER BY id',
          ['e2e-purge-%'],
        );

        expect({ state: { database: { idempotency_key: idempotencyKeyData } } }).toEqual(
          IdempotencyPurgeE2EExpected.PROCESS_EXPIRED_KEYS,
        );
        expect(changed).toEqual({ database: ['idempotency_key'] });
      });

      it('should purge the in-flight keys older than the in-flight TTL and keep the rest', async () => {
        await this.ctx.dataSource.query(
          `INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at)
           VALUES ('customer:101', 'e2e-stuck-in-flight', REPEAT('c', 64), 'in_flight', NULL, CURRENT_TIMESTAMP - INTERVAL 1 HOUR),
                  ('customer:101', 'e2e-stuck-completed', REPEAT('d', 64), 'completed', '{}', CURRENT_TIMESTAMP - INTERVAL 1 HOUR),
                  ('customer:101', 'e2e-stuck-fresh', REPEAT('e', 64), 'in_flight', NULL, CURRENT_TIMESTAMP)`,
        );

        const arrangedState = await this.ctx.readState();

        await this.ctx.idempotencyPurgeQueue.add('idempotency-purge', {});
        await this.ctx.waitFor('the stuck in-flight key to be purged', async () => {
          const [{ stuck }] = await this.ctx.dataSource.query(
            'SELECT COUNT(*) AS stuck FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-stuck-in-flight'],
          );

          return Number(stuck) === 0;
        });
        await this.waitForRun();

        const changed = await this.ctx.changedSince(arrangedState);
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT idempotency_key, status FROM idempotency_key WHERE idempotency_key LIKE ? ORDER BY id',
          ['e2e-stuck-%'],
        );

        expect({ state: { database: { idempotency_key: idempotencyKeyData } } }).toEqual(
          IdempotencyPurgeE2EExpected.PROCESS_STUCK_IN_FLIGHT_KEYS,
        );
        expect(changed).toEqual({ database: ['idempotency_key'] });
      });

      it('should complete a run that fails and purge on the next one', async () => {
        await this.ctx.dataSource.query(
          `INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at)
           VALUES ('customer:101', 'e2e-faulty-expired', REPEAT('f', 64), 'completed', NULL, '2026-01-01 00:00:00')`,
        );

        const arrangedState = await this.ctx.readState();

        const failedCount = await E2EFaultHelper.withoutTable(
          this.ctx.dataSource,
          'idempotency_key',
          async () => {
            await this.ctx.idempotencyPurgeQueue.add('idempotency-purge', {});
            await this.waitForRun();

            return await this.ctx.idempotencyPurgeQueue.getFailedCount();
          },
        );
        const keptData = await this.ctx.dataSource.query(
          "SELECT idempotency_key FROM idempotency_key WHERE idempotency_key = 'e2e-faulty-expired'",
        );

        await this.ctx.idempotencyPurgeQueue.add('idempotency-purge', {});
        await this.waitForRun();

        const changed = await this.ctx.changedSince(arrangedState);
        const purgedData = await this.ctx.dataSource.query(
          "SELECT idempotency_key FROM idempotency_key WHERE idempotency_key = 'e2e-faulty-expired'",
        );

        expect({
          state: {
            failedCount,
            kept: keptData,
            purged: purgedData,
            warnings: this.ctx.extractWarnings(),
          },
        }).toEqual(IdempotencyPurgeE2EExpected.PROCESS_FAILED_THEN_PURGED);
        expect(changed).toEqual({ database: ['idempotency_key'] });
      });
    });
  }

  private async waitForRun(): Promise<void> {
    await this.ctx.waitFor('the purge to run', async () => {
      const counts = await this.ctx.idempotencyPurgeQueue.getJobCounts('waiting', 'active');

      return counts.waiting + counts.active === 0;
    });
  }
}
