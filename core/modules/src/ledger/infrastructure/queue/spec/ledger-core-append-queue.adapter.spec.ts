import type { Queue } from 'bullmq';

import { LedgerActionEnum, LedgerActorTypeEnum, LedgerSubjectTypeEnum } from '@acme-libs/kernel';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { LedgerCoreAppendQueueAdapter } from '../ledger-core-append-queue.adapter';

describe('LedgerCoreAppendQueueAdapter', () => {
  let add: jest.Mock;
  let adapter: LedgerCoreAppendQueueAdapter;

  beforeEach(() => {
    add = jest.fn().mockResolvedValue({ id: '1' });
    adapter = new LedgerCoreAppendQueueAdapter({
      add,
    } as unknown as Queue<ILedgerAppendQueuePayload>);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('enqueue', () => {
    it('adds only the fields of the record as one job deduplicated by the operation key', async () => {
      const command = {
        operationKey: 'product-created:7',
        subjectType: LedgerSubjectTypeEnum.PRODUCT,
        subjectId: '7',
        action: LedgerActionEnum.PRODUCT_CREATED,
        actorType: LedgerActorTypeEnum.STAFF_USER,
        actorId: '2',
        payload: { name: 'Lamp' },
        occurredAt: '2026-01-05T08:00:00.000Z',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        timeoutMs: 500,
        extra: 'dropped',
      };

      await adapter.enqueue(command);

      expect(add).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledWith(
        'ledger-append',
        {
          operationKey: 'product-created:7',
          subjectType: LedgerSubjectTypeEnum.PRODUCT,
          subjectId: '7',
          action: LedgerActionEnum.PRODUCT_CREATED,
          actorType: LedgerActorTypeEnum.STAFF_USER,
          actorId: '2',
          payload: { name: 'Lamp' },
          occurredAt: '2026-01-05T08:00:00.000Z',
          correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        },
        { deduplication: { id: 'product-created:7' } },
      );
    });

    it('passes a failing add through', async () => {
      add.mockRejectedValue(new Error('redis is down'));

      const enqueueing = adapter.enqueue({
        operationKey: 'product-created:7',
        subjectType: LedgerSubjectTypeEnum.PRODUCT,
        subjectId: '7',
        action: LedgerActionEnum.PRODUCT_CREATED,
        actorType: LedgerActorTypeEnum.STAFF_USER,
        actorId: '2',
        payload: {},
        occurredAt: '2026-01-05T08:00:00.000Z',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        timeoutMs: 500,
      });

      await expect(enqueueing).rejects.toThrow('redis is down');
    });

    it('gives up on an add that hangs, as BullMQ does while Redis is down', async () => {
      jest.useFakeTimers();
      add.mockReturnValue(new Promise(() => undefined));

      const enqueueing = adapter.enqueue({
        operationKey: 'product-created:7',
        subjectType: LedgerSubjectTypeEnum.PRODUCT,
        subjectId: '7',
        action: LedgerActionEnum.PRODUCT_CREATED,
        actorType: LedgerActorTypeEnum.STAFF_USER,
        actorId: '2',
        payload: {},
        occurredAt: '2026-01-05T08:00:00.000Z',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        timeoutMs: 500,
      });

      jest.advanceTimersByTime(500);

      await expect(enqueueing).rejects.toThrow('Enqueue timed out after 500 ms');
    });

    it('clears the timer once the add settles', async () => {
      jest.useFakeTimers();

      await adapter.enqueue({
        operationKey: 'product-created:7',
        subjectType: LedgerSubjectTypeEnum.PRODUCT,
        subjectId: '7',
        action: LedgerActionEnum.PRODUCT_CREATED,
        actorType: LedgerActorTypeEnum.STAFF_USER,
        actorId: '2',
        payload: {},
        occurredAt: '2026-01-05T08:00:00.000Z',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        timeoutMs: 500,
      });

      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
