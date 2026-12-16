import { diag, DiagConsoleLogger } from '@opentelemetry/api';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { NodeSDK } from '@opentelemetry/sdk-node';

import { RedactingTraceExporter } from '../../exporters/redacting-trace.exporter';
import { TracerHelper } from '../tracer.helper';

jest.mock('@opentelemetry/sdk-node', () => ({
  NodeSDK: jest.fn().mockImplementation(() => ({
    start: jest.fn(),
    shutdown: jest.fn().mockResolvedValue(undefined),
  })),
}));
jest.mock('@opentelemetry/auto-instrumentations-node', () => ({
  getNodeAutoInstrumentations: jest.fn().mockReturnValue(['http-instrumentation']),
}));

describe('TracerHelper', () => {
  let env: NodeJS.ProcessEnv;
  let once: jest.SpyInstance;

  beforeEach(() => {
    env = process.env;
    process.env = { ...env };
    delete process.env.OTEL_SDK_DISABLED;
    delete process.env.OTEL_SERVICE_NAME;
    delete process.env.NODE_ENV;
    delete process.env.OTEL_DIAG_LOG_LEVEL;
    once = jest.spyOn(process, 'once').mockReturnValue(process);
  });

  afterEach(() => {
    process.env = env;
    jest.clearAllMocks();
  });

  describe('start', () => {
    it.each([undefined, 'true'])('stays off when OTEL_SDK_DISABLED is %p', (disabled) => {
      if (disabled !== undefined) {
        process.env.OTEL_SDK_DISABLED = disabled;
      }

      const sdk = TracerHelper.start() as unknown as {
        start: jest.Mock;
        shutdown: jest.Mock;
      } | null;

      expect(sdk).toBeNull();
      expect(NodeSDK).not.toHaveBeenCalled();
    });

    it('starts the SDK with the service and environment of the process', () => {
      process.env.OTEL_SDK_DISABLED = 'false';
      process.env.OTEL_SERVICE_NAME = 'customer-app';
      process.env.NODE_ENV = 'production';

      const sdk = TracerHelper.start() as unknown as {
        start: jest.Mock;
        shutdown: jest.Mock;
      } | null;

      const [[options]] = (NodeSDK as unknown as jest.Mock).mock.calls as [
        [{ resource: { attributes: Record<string, string> }; instrumentations: unknown[] }],
      ];

      expect(sdk?.start).toHaveBeenCalledTimes(1);
      expect(options.resource.attributes).toEqual({
        'service.name': 'customer-app',
        'deployment.environment.name': 'production',
      });
      expect(options.instrumentations).toEqual([['http-instrumentation']]);
    });

    it('keeps the values of queries and commands out of the spans', () => {
      process.env.OTEL_SDK_DISABLED = 'false';

      TracerHelper.start();

      const [[options]] = (NodeSDK as unknown as jest.Mock).mock.calls as [
        [{ traceExporter: unknown }],
      ];
      const [[instrumentations]] = (getNodeAutoInstrumentations as jest.Mock).mock.calls as [
        [
          {
            '@opentelemetry/instrumentation-mysql2': { maskStatement: boolean };
            '@opentelemetry/instrumentation-ioredis': {
              dbStatementSerializer: (commandName: string, commandArgs: string[]) => string;
            };
          },
        ],
      ];
      const mysql = instrumentations['@opentelemetry/instrumentation-mysql2'];
      const redis = instrumentations['@opentelemetry/instrumentation-ioredis'];

      expect(options.traceExporter).toBeInstanceOf(RedactingTraceExporter);
      expect(mysql).toEqual({ maskStatement: true });
      expect(redis.dbStatementSerializer('evalsha', ['job data'])).toBe('evalsha');
    });

    it('leaves the process signals to the shutdown hooks of Nest', () => {
      process.env.OTEL_SDK_DISABLED = 'false';

      const on = jest.spyOn(process, 'on').mockReturnValue(process);

      TracerHelper.start();

      expect(once).not.toHaveBeenCalled();
      expect(on).not.toHaveBeenCalled();
    });

    it('prints the SDK diagnostics when OTEL_DIAG_LOG_LEVEL is debug', () => {
      process.env.OTEL_SDK_DISABLED = 'false';
      process.env.OTEL_DIAG_LOG_LEVEL = 'debug';

      const setLogger = jest.spyOn(diag, 'setLogger').mockReturnValue(true);

      TracerHelper.start();

      expect(setLogger).toHaveBeenCalledWith(expect.any(DiagConsoleLogger), 70);
    });

    it('names an unnamed service and environment by the defaults', () => {
      process.env.OTEL_SDK_DISABLED = 'false';

      TracerHelper.start();

      const [[options]] = (NodeSDK as unknown as jest.Mock).mock.calls as [
        [{ resource: { attributes: Record<string, string> } }],
      ];

      expect(options.resource.attributes).toEqual({
        'service.name': 'unknown-service',
        'deployment.environment.name': 'development',
      });
    });
  });
});
