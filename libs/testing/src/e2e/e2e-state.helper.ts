import type { DataSource } from 'typeorm';

import type { IE2ERedis } from './e2e-redis.interface';

type StateValues = ReadonlyMap<string, string>;

export interface IE2EState {
  database: StateValues;
  queues: StateValues;
  cache: StateValues;
}

export interface IE2EStateChanges {
  database?: string[];
  queues?: string[];
  cache?: string[];
}

interface IE2EStateSource {
  dataSource: DataSource;
  redis: IE2ERedis;
  queuePrefix: string;
}

export class E2EStateHelper {
  private static readonly PARTS = ['database', 'queues', 'cache'] as const;
  private static readonly THROTTLE_PREFIX = 'throttle:';
  private static readonly SCHEDULED_JOB_PREFIX = 'repeat:';
  private static readonly JOB_LISTS = ['wait', 'paused', 'active'];
  private static readonly JOB_SETS = ['prioritized', 'delayed', 'failed', 'completed'];

  public static async read(source: IE2EStateSource): Promise<IE2EState> {
    const { dataSource, redis, queuePrefix } = source;
    const keys = (await redis.call('KEYS', '*')) as string[];
    const queueKeys = keys.filter((key) => key.startsWith(`${queuePrefix}:`));
    const cacheKeys = keys.filter(
      (key) => !queueKeys.includes(key) && !key.startsWith(E2EStateHelper.THROTTLE_PREFIX),
    );
    const [database, queues, cache] = await Promise.all([
      E2EStateHelper.readTables(dataSource),
      E2EStateHelper.readQueues(redis, queuePrefix, queueKeys),
      E2EStateHelper.readCache(redis, cacheKeys),
    ]);

    return { database: new Map(database), queues: new Map(queues), cache: new Map(cache) };
  }

  public static changes(before: IE2EState, after: IE2EState): IE2EStateChanges {
    const changes = E2EStateHelper.PARTS.map(
      (part) => [part, E2EStateHelper.changedNames(before[part], after[part])] as const,
    );

    return Object.fromEntries(changes.filter(([, names]) => names.length > 0));
  }

  private static changedNames(before: StateValues, after: StateValues): string[] {
    const names = [...new Set([...before.keys(), ...after.keys()])];

    return names.filter((name) => (before.get(name) ?? '') !== (after.get(name) ?? '')).sort();
  }

  private static async readTables(dataSource: DataSource): Promise<[string, string][]> {
    const tables: { name: string }[] = await dataSource.query(
      `SELECT table_name AS name FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'`,
    );

    return await Promise.all(
      tables.map(async ({ name }): Promise<[string, string]> => {
        const rows: unknown[] = await dataSource.query(`SELECT * FROM \`${name}\``);

        return [name, E2EStateHelper.join(rows.map((row) => JSON.stringify(row)))];
      }),
    );
  }

  private static async readQueues(
    redis: IE2ERedis,
    prefix: string,
    keys: string[],
  ): Promise<[string, string][]> {
    const names = [...new Set(keys.map((key) => key.slice(prefix.length + 1).split(':')[0]))];

    return await Promise.all(
      names.map(async (name): Promise<[string, string]> => {
        const jobs = await E2EStateHelper.readJobs(redis, `${prefix}:${name}`);

        return [name, E2EStateHelper.join(jobs)];
      }),
    );
  }

  private static async readJobs(redis: IE2ERedis, queueKey: string): Promise<string[]> {
    const reads = [
      ...E2EStateHelper.JOB_LISTS.map((state) => ({ state, command: 'LRANGE' })),
      ...E2EStateHelper.JOB_SETS.map((state) => ({ state, command: 'ZRANGE' })),
    ];
    const jobs = await Promise.all(
      reads.map(async ({ state, command }) => {
        const ids = (await redis.call(command, `${queueKey}:${state}`, '0', '-1')) as string[];
        const ownIds = ids.filter((id) => !id.startsWith(E2EStateHelper.SCHEDULED_JOB_PREFIX));

        return await Promise.all(
          ownIds.map(async (id) => {
            const fields = await redis.call('HGETALL', `${queueKey}:${id}`);

            return JSON.stringify({ state, id, fields });
          }),
        );
      }),
    );

    return jobs.flat();
  }

  private static async readCache(redis: IE2ERedis, keys: string[]): Promise<[string, string][]> {
    return await Promise.all(
      keys.map(async (key): Promise<[string, string]> => {
        const value = await redis.call('GET', key);

        return [key, String(value)];
      }),
    );
  }

  private static join(lines: string[]): string {
    return lines.sort().join('\n');
  }
}
