import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { ProductSoldOutArchiveScheduleCase } from '../product-sold-out-archive-schedule.case';
import type { IProductSoldOutArchiveSchedulePort } from '../../../outbound';

describe('ProductSoldOutArchiveScheduleCase', () => {
  let schedule: jest.Mocked<IProductSoldOutArchiveSchedulePort>;
  let logger: PinoLoggerMock;
  let scheduleCase: ProductSoldOutArchiveScheduleCase;

  beforeEach(() => {
    schedule = { register: jest.fn() };
    schedule.register.mockResolvedValue(undefined);
    logger = makePinoLoggerMock();
    scheduleCase = new ProductSoldOutArchiveScheduleCase(schedule, logger);
  });

  describe('execute', () => {
    it('registers the archive every five minutes and logs the pattern', async () => {
      await scheduleCase.execute();

      expect(schedule.register).toHaveBeenCalledWith({ pattern: '*/5 * * * *' });
      expect(logger.info.mock.calls).toEqual([
        [{ pattern: '*/5 * * * *' }, 'Sold-out archive scheduled'],
      ]);
    });

    it('passes a failing registration through, so the app does not start without its schedule', async () => {
      schedule.register.mockRejectedValue(new Error('redis is down'));

      await expect(scheduleCase.execute()).rejects.toThrow('redis is down');

      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
