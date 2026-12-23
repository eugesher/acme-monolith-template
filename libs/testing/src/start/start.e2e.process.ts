import { context, propagation, trace } from '@opentelemetry/api';
import type { Redis } from 'ioredis';

import type { Maybe } from '@acme-libs/toolkit';

export type StartE2ESettings = Record<string, Maybe<string>>;

export interface IStartE2ELine {
  level: number;
  msg: string;
  app?: string;
  context?: string;
  correlationId?: string;
  req?: { method: string; url: string; headers: Record<string, string> };
  traceId?: string;
  err?: {
    type: string;
    message: string;
    stack: string;
    code?: string;
    errno?: number;
    sqlState?: string;
  };
}

interface IStartE2ERedisModule {
  Redis: { prototype: Redis };
}

export class StartE2EProcess {
  private static readonly PORT = 3190;
  public readonly url: string = `http://127.0.0.1:${StartE2EProcess.PORT}`;
  public readonly lines: IStartE2ELine[] = [];

  private static readonly POLL_INTERVAL_MS = 50;
  private static readonly POLL_ATTEMPTS = 400;

  private text = '';
  private readonly exitCodes: number[] = [];
  private readonly signals: unknown[] = [];
  private readonly mocks: { mockRestore: () => void }[] = [];
  private readonly redisClients = new Set<Redis>();
  private readonly environment = { ...process.env };
  private readonly foreignListeners = process.listeners('SIGTERM');

  public get exitCode(): number | undefined {
    return this.exitCodes[0];
  }

  public get output(): string {
    return this.text;
  }

  private constructor(private readonly main: () => unknown) {}

  public static async run(
    main: () => unknown,
    settings: StartE2ESettings,
  ): Promise<StartE2EProcess> {
    const started = new StartE2EProcess(main);

    StartE2EProcess.applySettings({ PORT: String(StartE2EProcess.PORT), ...settings });
    jest.resetModules();
    jest.doMock('import-in-the-middle/register-hooks.mjs', () => ({ register: jest.fn() }));
    started.isolate();
    started.trackRedisClients();
    started.main();
    await started.waitFor(
      'the start or the exit',
      async () => started.exitCode !== undefined || (await started.isListening()),
    );

    return started;
  }

  public async stop(): Promise<unknown[]> {
    if (this.exitCode === undefined) {
      process
        .listeners('SIGTERM')
        .filter((listener) => !this.foreignListeners.includes(listener))
        .forEach((listener) => listener('SIGTERM'));
      await this.waitFor('the stop', () => Promise.resolve(this.signals.length > 0));
    }

    this.redisClients.forEach((client) => client.disconnect());
    [context, propagation, trace].forEach((api) => api.disable());
    this.mocks.forEach((mock) => mock.mockRestore());
    Object.keys(process.env).forEach((name) => Reflect.deleteProperty(process.env, name));
    Object.assign(process.env, this.environment);

    return this.signals;
  }

  public async waitFor(description: string, settled: () => Promise<boolean>): Promise<void> {
    for (let attempt = 1; attempt <= StartE2EProcess.POLL_ATTEMPTS; attempt++) {
      if (await settled()) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, StartE2EProcess.POLL_INTERVAL_MS));
    }

    throw new Error(`Timed out waiting for ${description}: ${this.text}`);
  }

  private static applySettings(settings: StartE2ESettings): void {
    Object.entries(settings).forEach(([name, value]) => {
      if (value === undefined) {
        Reflect.deleteProperty(process.env, name);
      } else {
        process.env[name] = value;
      }
    });
  }

  private isolate(): void {
    const capture = (chunk: unknown): boolean => {
      this.capture(String(chunk));

      return true;
    };
    const exit = (code?: number | string | null): never => {
      this.exitCodes.push(Number(code));

      if (!this.text.includes('bootstrap error')) {
        throw new Error('The process exits here');
      }

      return undefined as never;
    };

    this.mocks.push(
      jest.spyOn(process.stdout, 'write').mockImplementation(capture),
      jest.spyOn(process.stderr, 'write').mockImplementation(capture),
      jest.spyOn(console, 'debug').mockImplementation(capture),
      jest.spyOn(process, 'exit').mockImplementation(exit),
      jest.spyOn(process, 'abort').mockImplementation(() => exit(134)),
      jest.spyOn(process, 'kill').mockImplementation((_pid, signal) => {
        this.signals.push(signal);

        return true;
      }),
    );
  }

  private capture(chunk: string): void {
    this.text += chunk;

    if (chunk.startsWith('{')) {
      const lines = chunk.trim().split('\n');

      this.lines.push(...lines.map((line) => JSON.parse(line) as IStartE2ELine));
    }
  }

  private trackRedisClients(): void {
    const { Redis: RedisClient } = jest.requireActual<IStartE2ERedisModule>('ioredis');
    const connect = Reflect.get<Redis, 'connect'>(RedisClient.prototype, 'connect');
    const redisClients = this.redisClients;

    this.mocks.push(
      jest.spyOn(RedisClient.prototype, 'connect').mockImplementation(async function (this: Redis) {
        redisClients.add(this);

        await connect.call(this);
      }),
    );
  }

  private async isListening(): Promise<boolean> {
    try {
      await fetch(`${this.url}/api/health`);

      return true;
    } catch {
      return false;
    }
  }
}
