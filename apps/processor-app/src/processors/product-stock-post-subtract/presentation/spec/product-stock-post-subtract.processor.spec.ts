import type { Job } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductCorePort } from '@acme-core/contracts/product';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

import { ProductStockPostSubtractProcessor } from '../product-stock-post-subtract.processor';

describe('ProductStockPostSubtractProcessor', () => {
  let correlationIds: string[];
  let job: Job<IProductStockPostSubtractQueuePayload>;
  let product: jest.Mocked<IProductCorePort>;
  let logger: PinoLoggerMock;
  let processor: ProductStockPostSubtractProcessor;

  beforeEach(() => {
    correlationIds = [];
    job = {
      data: {
        productIds: ['100', '106'],
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: '101',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
      },
      attemptsMade: 2,
      opts: { attempts: 3 },
    } as Job<IProductStockPostSubtractQueuePayload>;
    product = {
      create: jest.fn(),
      update: jest.fn(),
      publish: jest.fn(),
      archive: jest.fn(),
      archiveSoldOut: jest.fn(),
      lockOnSale: jest.fn(),
    };
    product.archiveSoldOut.mockImplementation(() => {
      correlationIds.push(CorrelationContextHelper.current('ProductStockPostSubtractProcessor'));

      return Promise.resolve();
    });
    logger = makePinoLoggerMock();
    processor = new ProductStockPostSubtractProcessor(product, logger);
  });

  describe('process', () => {
    it('archives the sold-out products of the job under the correlation id of the subtraction', async () => {
      await processor.process(job);

      expect(product.archiveSoldOut).toHaveBeenCalledWith({
        productIds: ['100', '106'],
        actorType: 'customer',
        actorId: '101',
      });
      expect(correlationIds).toEqual(['c0ffee00-0000-4000-8000-000000000001']);
    });

    it('passes a failing check through, so BullMQ retries the job', async () => {
      product.archiveSoldOut.mockRejectedValue(new Error('deadlock'));

      await expect(processor.process(job)).rejects.toThrow('deadlock');
    });
  });

  describe('onWorkerFailed', () => {
    beforeEach(() => {
      logger.warn.mockImplementation(() => {
        correlationIds.push(CorrelationContextHelper.current('ProductStockPostSubtractProcessor'));
      });
    });

    it('listens to the failed attempts of its worker', () => {
      const { prototype } = ProductStockPostSubtractProcessor;
      const onWorkerFailed = Reflect.get(prototype, 'onWorkerFailed') as object;

      expect(Reflect.getMetadata('bullmq:worker_events_metadata', onWorkerFailed)).toEqual({
        eventName: 'failed',
      });
    });

    it('reports a failed attempt inside the correlation context of the subtraction', async () => {
      const error = new Error('deadlock');

      await processor.onWorkerFailed(job, error);

      expect(logger.warn).toHaveBeenCalledWith(
        { productIds: ['100', '106'], attempt: 2, attempts: 3, err: error },
        'Post-subtract check failed, Bull retries the job',
      );
      expect(correlationIds).toEqual(['c0ffee00-0000-4000-8000-000000000001']);
    });
  });
});
