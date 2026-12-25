import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

import { ProductStockCorePostSubtractQueueAdapter } from '../product-stock-core-post-subtract-queue.adapter';
import type { IProductStockCorePostSubtractAnnounceCommand } from '../../../outbound';

describe('ProductStockCorePostSubtractQueueAdapter', () => {
  const correlationId = 'c0ffee00-0000-4000-8000-000000000001';

  let add: jest.Mock;
  let command: IProductStockCorePostSubtractAnnounceCommand;
  let logger: PinoLoggerMock;
  let adapter: ProductStockCorePostSubtractQueueAdapter;

  beforeEach(() => {
    add = jest.fn().mockResolvedValue({ id: '1' });
    command = {
      productIds: ['100', '106'],
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: '101',
    };
    logger = makePinoLoggerMock();
    adapter = new ProductStockCorePostSubtractQueueAdapter(
      { add } as unknown as Queue<IProductStockPostSubtractQueuePayload>,
      2,
      500,
      logger,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('announce', () => {
    it('adds the products as one job under the correlation id of the request', async () => {
      await CorrelationContextHelper.run(() => adapter.announce(command), correlationId);

      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith('product-stock-post-subtract', {
        productIds: ['100', '106'],
        actorType: 'customer',
        actorId: '101',
        correlationId,
      });
    });

    it('retries a failed add and logs it for a replay once the attempts are spent', async () => {
      const error = new Error('redis is down');

      add.mockRejectedValue(error);

      await CorrelationContextHelper.run(() => adapter.announce(command), correlationId);

      expect(add).toHaveBeenCalledTimes(2);
      expect(logger.error).toHaveBeenCalledWith(
        {
          err: error,
          correlationId,
          products: [{ id: '100' }, { id: '106' }],
          actorType: 'customer',
          actorId: '101',
        },
        'Post-subtract enqueue failed permanently: the out-of-stock check of these products did not run, replay it',
      );

      const [[logged]] = logger.error.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
    });

    it('gives up on an add that hangs, as BullMQ does while Redis is down', async () => {
      jest.useFakeTimers();
      add.mockReturnValue(new Promise(() => undefined));

      const announcing = CorrelationContextHelper.run(
        () => adapter.announce(command),
        correlationId,
      );

      await jest.runAllTimersAsync();
      await announcing;

      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({ err: new Error('Enqueue timed out after 500 ms') }),
        expect.any(String),
      );
    });

    it('clears the timer once the add settles', async () => {
      jest.useFakeTimers();

      await CorrelationContextHelper.run(() => adapter.announce(command), correlationId);

      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
