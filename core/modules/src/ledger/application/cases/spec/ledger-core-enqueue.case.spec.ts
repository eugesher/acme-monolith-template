import { LedgerActionEnum, LedgerActorTypeEnum, LedgerSubjectTypeEnum } from '@acme-libs/kernel';
import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { LedgerCoreEnqueueCase } from '../ledger-core-enqueue.case';
import type { ILedgerCoreAppendPort } from '../../../outbound';

describe('LedgerCoreEnqueueCase', () => {
  let append: jest.Mocked<ILedgerCoreAppendPort>;
  let logger: PinoLoggerMock;
  let enqueueCase: LedgerCoreEnqueueCase;

  beforeEach(() => {
    append = { enqueue: jest.fn() };
    append.enqueue.mockResolvedValue();
    logger = makePinoLoggerMock();
    enqueueCase = new LedgerCoreEnqueueCase(append, 2, 500, logger);
  });

  describe('execute', () => {
    it('adds the record with the correlation id of the context once and logs it under its subject and operation key', async () => {
      await CorrelationContextHelper.run(
        () =>
          enqueueCase.execute({
            operationKey: 'product-created:7',
            subjectType: LedgerSubjectTypeEnum.PRODUCT,
            subjectId: '7',
            action: LedgerActionEnum.PRODUCT_CREATED,
            actorType: LedgerActorTypeEnum.STAFF_USER,
            actorId: '2',
            payload: { name: 'Lamp' },
            occurredAt: '2026-01-05T08:00:00.000Z',
          }),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      expect(append.enqueue).toHaveBeenCalledTimes(1);
      expect(append.enqueue).toHaveBeenCalledWith({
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
      });
      expect(logger.info).toHaveBeenCalledWith(
        { subjectType: 'product', subjectId: '7', operationKey: 'product-created:7' },
        'Ledger record enqueued',
      );
    });

    it('retries a failed add and logs each retry', async () => {
      append.enqueue.mockRejectedValueOnce(new Error('redis is down')).mockResolvedValue(undefined);

      await CorrelationContextHelper.run(
        () =>
          enqueueCase.execute({
            operationKey: 'product-created:7',
            subjectType: LedgerSubjectTypeEnum.PRODUCT,
            subjectId: '7',
            action: LedgerActionEnum.PRODUCT_CREATED,
            actorType: LedgerActorTypeEnum.STAFF_USER,
            actorId: '2',
            payload: {},
            occurredAt: '2026-01-05T08:00:00.000Z',
          }),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      expect(append.enqueue).toHaveBeenCalledTimes(2);
      expect(logger.warn).toHaveBeenCalledWith(
        {
          err: new Error('redis is down'),
          correlationId: 'c0ffee00-0000-4000-8000-000000000001',
          attempt: 1,
          subjectType: 'product',
          subjectId: '7',
          actorType: 'staff-user',
          actorId: '2',
          operationKey: 'product-created:7',
        },
        'Ledger enqueue failed — retrying',
      );
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('logs the record for replay after the configured attempts instead of throwing', async () => {
      append.enqueue.mockRejectedValue(new Error('redis is down'));

      await CorrelationContextHelper.run(
        () =>
          enqueueCase.execute({
            operationKey: 'product-created:7',
            subjectType: LedgerSubjectTypeEnum.PRODUCT,
            subjectId: '7',
            action: LedgerActionEnum.PRODUCT_CREATED,
            actorType: LedgerActorTypeEnum.STAFF_USER,
            actorId: '2',
            payload: {},
            occurredAt: '2026-01-05T08:00:00.000Z',
          }),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      expect(append.enqueue).toHaveBeenCalledTimes(2);
      expect(logger.info).not.toHaveBeenCalled();
      expect(logger.error).toHaveBeenCalledWith(
        {
          err: new Error('redis is down'),
          correlationId: 'c0ffee00-0000-4000-8000-000000000001',
          subjectType: 'product',
          subjectId: '7',
          actorType: 'staff-user',
          actorId: '2',
          operationKey: 'product-created:7',
        },
        'Ledger enqueue failed permanently: the record may be absent from the queue and the ledger, replay this record',
      );
    });
  });
});
