import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import type {
  ILedgerAppendQueuePayload,
  ILedgerCoreEnqueueCommand,
} from '@acme-core/contracts/ledger';

import { LedgerCoreQueueAdapter } from '../ledger-core-queue.adapter';

describe('LedgerCoreQueueAdapter', () => {
  const correlationId = 'c0ffee00-0000-4000-8000-000000000001';

  let add: jest.Mock;
  let command: ILedgerCoreEnqueueCommand;
  let logger: PinoLoggerMock;
  let adapter: LedgerCoreQueueAdapter;

  beforeEach(() => {
    add = jest.fn().mockResolvedValue({ id: '1' });
    command = {
      operationKey: 'product-created:7',
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId: '7',
      action: LedgerActionEnum.PRODUCT_CREATED,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId: '2',
      payload: { name: 'Lamp' },
      occurredAt: '2026-01-05T08:00:00.000Z',
    };
    logger = makePinoLoggerMock();
    adapter = new LedgerCoreQueueAdapter(
      { add } as unknown as Queue<ILedgerAppendQueuePayload>,
      2,
      500,
      logger,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('enqueue', () => {
    it('adds only the fields of the record under the correlation id of the request as one job deduplicated by the operation key', async () => {
      const commandWithExtra = { ...command, extra: 'dropped' };

      await CorrelationContextHelper.run(() => adapter.enqueue(commandWithExtra), correlationId);

      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith(
        'ledger-append',
        { ...command, correlationId },
        { deduplication: { id: 'product-created:7' } },
      );
    });

    it('logs the added record under its subject and operation key', async () => {
      await CorrelationContextHelper.run(() => adapter.enqueue(command), correlationId);

      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { subjectType: 'product', subjectId: '7', operationKey: 'product-created:7' },
        'Ledger record enqueued',
      );
    });

    it('retries a failed add and logs each retry', async () => {
      const error = new Error('redis is down');

      add.mockRejectedValueOnce(error);

      await CorrelationContextHelper.run(() => adapter.enqueue(command), correlationId);

      expect(add).toHaveBeenCalledTimes(2);
      expect(logger.warn).toHaveBeenCalledWith(
        {
          err: error,
          correlationId,
          attempt: 1,
          subjectType: 'product',
          subjectId: '7',
          actorType: 'staff-user',
          actorId: '2',
          operationKey: 'product-created:7',
        },
        'Ledger enqueue failed — retrying',
      );

      const [[logged]] = logger.warn.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('logs the record for replay after the configured attempts instead of throwing', async () => {
      const error = new Error('redis is down');

      add.mockRejectedValue(error);

      await CorrelationContextHelper.run(() => adapter.enqueue(command), correlationId);

      expect(add).toHaveBeenCalledTimes(2);
      expect(logger.info).not.toHaveBeenCalled();
      expect(logger.error).toHaveBeenCalledWith(
        {
          err: error,
          correlationId,
          subjectType: 'product',
          subjectId: '7',
          actorType: 'staff-user',
          actorId: '2',
          operationKey: 'product-created:7',
        },
        'Ledger enqueue failed permanently: the record may be absent from the queue and the ledger, replay this record',
      );

      const [[logged]] = logger.error.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
    });

    it('gives up on an add that hangs, as BullMQ does while Redis is down', async () => {
      jest.useFakeTimers();
      add.mockReturnValue(new Promise(() => undefined));

      const enqueueing = CorrelationContextHelper.run(
        () => adapter.enqueue(command),
        correlationId,
      );

      await jest.runAllTimersAsync();
      await enqueueing;

      expect(logger.error).toHaveBeenCalledWith(
        expect.objectContaining({ err: new Error('Enqueue timed out after 500 ms') }),
        expect.any(String),
      );
    });

    it('clears the timer once the add settles', async () => {
      jest.useFakeTimers();

      await CorrelationContextHelper.run(() => adapter.enqueue(command), correlationId);

      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
