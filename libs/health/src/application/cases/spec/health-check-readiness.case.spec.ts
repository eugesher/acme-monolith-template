import { AppNameEnum, HealthDependencyStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { HealthCheckReadinessCase } from '../health-check-readiness.case';

const ok = { status: HealthDependencyStatusEnum.OK, latencyMs: 2 };
const failed = { status: HealthDependencyStatusEnum.ERROR, latencyMs: null };

describe('HealthCheckReadinessCase', () => {
  let logger: PinoLoggerMock;

  beforeEach(() => {
    logger = makePinoLoggerMock();
  });

  describe('execute', () => {
    it('is ready when every dependency is ok, and logs nothing', async () => {
      const checkReadinessCase = new HealthCheckReadinessCase(
        {
          probeAll: () =>
            Promise.resolve({
              database: { status: HealthDependencyStatusEnum.OK, latencyMs: 2 },
              cache: { status: HealthDependencyStatusEnum.OK, latencyMs: 1 },
            }),
        },
        logger,
      );

      const view = await checkReadinessCase.execute(AppNameEnum.CUSTOMER_APP);

      expect(view).toEqual({
        status: 'ready',
        app: 'customer-app',
        dependencies: {
          database: { status: 'ok', latencyMs: 2 },
          cache: { status: 'ok', latencyMs: 1 },
        },
      });
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it.each([
      [['database'], failed, ok],
      [['cache'], ok, failed],
      [['database', 'cache'], failed, failed],
    ])('is not ready when %j fails, and names it in the log', async (names, database, cache) => {
      const checkReadinessCase = new HealthCheckReadinessCase(
        { probeAll: () => Promise.resolve({ database, cache }) },
        logger,
      );

      const view = await checkReadinessCase.execute(AppNameEnum.CUSTOMER_APP);

      expect(view).toEqual({
        status: 'not-ready',
        app: 'customer-app',
        dependencies: { database, cache },
      });
      expect(logger.warn).toHaveBeenCalledWith({ failed: names }, 'Readiness check failed');
    });
  });
});
