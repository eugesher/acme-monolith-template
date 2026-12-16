import { RequestMethod } from '@nestjs/common';
import { trace } from '@opentelemetry/api';
import { PinoLogger } from 'nestjs-pino';

import { AppNameEnum } from '@acme-libs/kernel';

import { CorrelationContextHelper } from '../../../correlation/correlation-context.helper';
import { LoggerSetupConfig } from '../logger-setup.config';

describe('LoggerSetupConfig', () => {
  let env: NodeJS.ProcessEnv;

  beforeEach(() => {
    env = process.env;
    process.env = { ...env };
    delete process.env.NODE_ENV;
    delete process.env.LOG_LEVEL;
  });

  afterEach(() => {
    process.env = env;
  });

  it('logs every route', () => {
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    expect(config.forRoutes).toEqual([{ path: '*path', method: RequestMethod.ALL }]);
  });

  it('logs info without pretty printing in production', () => {
    process.env.NODE_ENV = 'production';

    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    expect(config.pinoHttp.level).toBe('info');
    expect(config.pinoHttp.transport).toBeUndefined();
  });

  it.each(['development', 'test', undefined])(
    'logs debug through pino-pretty on one line when NODE_ENV is %s',
    (nodeEnv) => {
      process.env.NODE_ENV = nodeEnv;

      const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

      expect(config.pinoHttp.level).toBe('debug');
      expect(config.pinoHttp.transport).toEqual({
        target: 'pino-pretty',
        options: {
          colorize: true,
          singleLine: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
          messageFormat: '[{app}] {if context}[{context}] {end}{msg}',
          ignore: 'pid,hostname,app,context',
        },
      });
    },
  );

  it('takes the level from LOG_LEVEL when it is set', () => {
    process.env.NODE_ENV = 'production';
    process.env.LOG_LEVEL = 'warn';

    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    expect(config.pinoHttp.level).toBe('warn');
  });

  it('adds the app name to every log line', () => {
    const config = new LoggerSetupConfig(AppNameEnum.CUSTOMER_APP);

    const mixin = config.pinoHttp.mixin?.({}, 30, {} as never);

    expect(mixin).toEqual({ app: 'customer-app' });
  });

  it('adds the trace and span ids of the active span', () => {
    const span = trace.wrapSpanContext({
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
      traceFlags: 1,
    });

    jest.spyOn(trace, 'getActiveSpan').mockReturnValue(span);

    const config = new LoggerSetupConfig(AppNameEnum.CUSTOMER_APP);
    const mixin = config.pinoHttp.mixin?.({}, 30, {} as never);

    expect(mixin).toEqual({
      app: 'customer-app',
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
    });
  });

  it('uses the inbound correlation id as the request id and returns it in the response', () => {
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);
    const req = { headers: { 'x-correlation-id': 'c0ffee00-0000-4000-8000-000000000001' } };
    const res = { headersSent: false, setHeader: jest.fn() };

    const id = config.pinoHttp.genReqId?.(req as never, res as never);

    expect(id).toBe('c0ffee00-0000-4000-8000-000000000001');
    expect(res.setHeader).toHaveBeenCalledWith(
      'x-correlation-id',
      'c0ffee00-0000-4000-8000-000000000001',
    );
  });

  it('adds the correlation id of the context to every log line', async () => {
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    const mixin = await CorrelationContextHelper.run(
      () => Promise.resolve(config.pinoHttp.mixin?.({}, 30, {} as never)),
      'c0ffee00-0000-4000-8000-000000000001',
    );

    expect(mixin).toEqual({
      app: 'staff-app',
      correlationId: 'c0ffee00-0000-4000-8000-000000000001',
    });
  });

  it('leaves the request log props to the context', () => {
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    expect(config.pinoHttp.customProps).toBeUndefined();
  });

  it('removes the authorization, cookie and set-cookie headers', () => {
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);

    expect(config.pinoHttp.redact).toEqual({
      paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      remove: true,
    });
  });

  it('logs a query failure without its SQL and values, under the error key or as the error itself', () => {
    process.env.NODE_ENV = 'production';

    const sqlMessage = "Duplicate entry 'ann@example.com' for key 'customer.uq_customer_email'";
    const error = Object.assign(new Error(sqlMessage), {
      code: 'ER_DUP_ENTRY',
      sqlMessage,
      sql: "INSERT INTO customer (email) VALUES ('ann@example.com')",
    });
    const config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);
    const lines: string[] = [];
    const stream = { write: (line: string): number => lines.push(line) };
    const logger = new PinoLogger({ pinoHttp: [config.pinoHttp, stream] });

    logger.error({ err: error }, 'Failed');
    logger.error(error, 'Failed');

    const messages = lines.map(
      (line) => (JSON.parse(line) as { err: { message: string } }).err.message,
    );

    expect(messages).toEqual([
      'ER_DUP_ENTRY on customer.uq_customer_email',
      'ER_DUP_ENTRY on customer.uq_customer_email',
    ]);
    expect(lines.join()).not.toContain('ann@example.com');
  });

  describe('request line', () => {
    let config: LoggerSetupConfig;

    beforeEach(() => {
      config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);
    });

    it('names the method, the path, the status and the duration of a completed request', () => {
      const message = config.pinoHttp.customSuccessMessage?.(
        { method: 'GET', url: '/api/health' } as never,
        { statusCode: 200 } as never,
        3,
      );

      expect(message).toBe('GET /api/health 200 3ms');
    });

    it('names the method, the path, the status and the error of a failed request', () => {
      const message = config.pinoHttp.customErrorMessage?.(
        { method: 'POST', url: '/api/orders' } as never,
        { statusCode: 500 } as never,
        new Error('failed with status code 500'),
      );

      expect(message).toBe('POST /api/orders 500 failed: failed with status code 500');
    });
  });

  describe('customLogLevel', () => {
    let config: LoggerSetupConfig;

    beforeEach(() => {
      config = new LoggerSetupConfig(AppNameEnum.STAFF_APP);
    });

    it('logs a failed request as error', () => {
      const level = config.pinoHttp.customLogLevel?.(
        {} as never,
        { statusCode: 200 } as never,
        new Error('socket hang up'),
      );

      expect(level).toBe('error');
    });

    it('logs a 5xx response as error', () => {
      const level = config.pinoHttp.customLogLevel?.({} as never, { statusCode: 500 } as never);

      expect(level).toBe('error');
    });

    it('logs a 4xx response as warn', () => {
      const level = config.pinoHttp.customLogLevel?.({} as never, { statusCode: 400 } as never);

      expect(level).toBe('warn');
    });

    it('logs a response below 400 as info', () => {
      const level = config.pinoHttp.customLogLevel?.({} as never, { statusCode: 399 } as never);

      expect(level).toBe('info');
    });
  });
});
