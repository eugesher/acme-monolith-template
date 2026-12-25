import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { JobFailureHelper } from '../job-failure.helper';

describe('JobFailureHelper', () => {
  describe('report', () => {
    const error = new Error('deadlock');
    let logger: jest.Mocked<ILoggerPort>;

    beforeEach(() => {
      logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
    });

    it('logs a failed attempt with attempts left as a retry', () => {
      JobFailureHelper.report({
        logger,
        label: 'Item sync',
        context: { itemId: '7' },
        attempt: 1,
        attempts: 3,
        error,
      });

      expect(logger.warn).toHaveBeenCalledWith(
        { err: error, itemId: '7', attempt: 1, attempts: 3 },
        'Item sync failed, Bull retries the job',
      );

      const [[logged]] = logger.warn.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('logs the last failed attempt for a replay', () => {
      JobFailureHelper.report({
        logger,
        label: 'Item sync',
        context: { itemId: '7' },
        attempt: 3,
        attempts: 3,
        error,
      });

      expect(logger.error).toHaveBeenCalledWith(
        { err: error, itemId: '7', attempt: 3, attempts: 3 },
        'Item sync failed permanently: the job stays in the failed set of the queue, replay it',
      );

      const [[logged]] = logger.error.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });
});
