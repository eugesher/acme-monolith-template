import type { DataSource, QueryRunner } from 'typeorm';

import type { IE2ERedis } from './e2e-redis.interface';

interface IE2EFaultStatement {
  dataSource: DataSource;
  pattern: RegExp;
  action: () => Promise<unknown>;
}

export class E2EFaultHelper {
  public static async withoutRedisCommands<T>(
    redis: IE2ERedis,
    commands: string[],
    work: () => Promise<T>,
  ): Promise<T> {
    const denied = commands.map((command) => `-${command}`);

    await redis.call('ACL', 'SETUSER', 'default', ...denied);

    try {
      return await work();
    } finally {
      await redis.call('ACL', 'SETUSER', 'default', '+@all');
    }
  }

  public static async withoutTable<T>(
    dataSource: DataSource,
    table: string,
    work: () => Promise<T>,
  ): Promise<T> {
    await dataSource.query(`RENAME TABLE \`${table}\` TO \`${table}_moved\``);

    try {
      return await work();
    } finally {
      await dataSource.query(`RENAME TABLE \`${table}_moved\` TO \`${table}\``);
    }
  }

  public static async beforeStatement<T>(
    statement: IE2EFaultStatement,
    work: () => Promise<T>,
  ): Promise<T> {
    const { dataSource, pattern, action } = statement;
    const runner = dataSource.createQueryRunner();
    const prototype = Object.getPrototypeOf(runner) as QueryRunner;
    const query = Reflect.get<QueryRunner, 'query'>(prototype, 'query');
    let isActing = false;

    await runner.release();

    const spy = jest.spyOn(prototype, 'query').mockImplementation(async function (
      this: QueryRunner,
      ...args: Parameters<QueryRunner['query']>
    ) {
      if (!isActing && pattern.test(args[0])) {
        isActing = true;

        try {
          await action();
        } finally {
          isActing = false;
        }
      }

      return (await query.apply(this, args)) as unknown;
    });

    try {
      return await work();
    } finally {
      spy.mockRestore();
    }
  }
}
