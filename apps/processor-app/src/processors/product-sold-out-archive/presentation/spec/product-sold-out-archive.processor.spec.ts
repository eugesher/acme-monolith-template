import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { IProductCorePort } from '@acme-core/contracts/product';

import { ProductSoldOutArchiveProcessor } from '../product-sold-out-archive.processor';
import type { IProductSoldOutArchiveQueuePayload } from '../../queues';

describe('ProductSoldOutArchiveProcessor', () => {
  let correlationIds: string[];
  let queue: jest.Mocked<Pick<Queue<IProductSoldOutArchiveQueuePayload>, 'upsertJobScheduler'>>;
  let product: jest.Mocked<IProductCorePort>;
  let logger: PinoLoggerMock;
  let processor: ProductSoldOutArchiveProcessor;

  beforeEach(() => {
    correlationIds = [];
    queue = { upsertJobScheduler: jest.fn() };
    product = {
      create: jest.fn(),
      update: jest.fn(),
      publish: jest.fn(),
      archive: jest.fn(),
      archiveSoldOut: jest.fn(),
      lockOnSale: jest.fn(),
    };
    product.archiveSoldOut.mockImplementation(() => {
      correlationIds.push(CorrelationContextHelper.current('ProductSoldOutArchiveProcessor'));

      return Promise.resolve();
    });
    logger = makePinoLoggerMock();
    processor = new ProductSoldOutArchiveProcessor(
      queue as unknown as Queue<IProductSoldOutArchiveQueuePayload>,
      product,
      logger,
    );
  });

  describe('onApplicationBootstrap', () => {
    it('schedules the archive every five minutes and logs it', async () => {
      await processor.onApplicationBootstrap();

      expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
        'product-sold-out-archive',
        { pattern: '*/5 * * * *' },
        { name: 'product-sold-out-archive' },
      );
      expect(logger.info).toHaveBeenCalledWith(
        { pattern: '*/5 * * * *' },
        'Sold-out archive scheduled',
      );
      expect(product.archiveSoldOut).not.toHaveBeenCalled();
    });

    it('lets a failed registration stop the start of the application', async () => {
      queue.upsertJobScheduler.mockRejectedValue(new Error('redis is down'));

      await expect(processor.onApplicationBootstrap()).rejects.toThrow('redis is down');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });

  describe('process', () => {
    it('archives every sold-out product on behalf of the system', async () => {
      await processor.process();

      expect(product.archiveSoldOut).toHaveBeenCalledWith({
        productIds: undefined,
        actorType: 'system',
        actorId: null,
      });
    });

    it('opens a new correlation context on every job', async () => {
      await processor.process();
      await processor.process();

      expect(correlationIds).toEqual([
        expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
        expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
      ]);
      expect(correlationIds[0]).not.toEqual(correlationIds[1]);
    });

    it('logs a failed archive and leaves it to the next tick', async () => {
      const error = new Error('deadlock');

      product.archiveSoldOut.mockRejectedValue(error);

      await expect(processor.process()).resolves.toBeUndefined();
      expect(logger.warn).toHaveBeenCalledWith(
        { err: error },
        'Sold-out archive failed, the next tick retries',
      );
    });
  });
});
