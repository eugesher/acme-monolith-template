import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { IIdempotencyCoreRunCommand } from '@acme-core/contracts/idempotency';

import { IdempotencyKeyAggregate } from '../../../domain';
import { IdempotencyCoreRunCase } from '../idempotency-core-run.case';
import type { IIdempotencyCoreRepositoryPort } from '../../../outbound';

describe('IdempotencyCoreRunCase', () => {
  const requestFingerprint = '3cb0b58ca4059f9bd12b3a2586f5b6a27ce031d03f37b2031f01bfe8910c8727';

  let calls: string[];
  let command: IIdempotencyCoreRunCommand;
  let work: jest.Mock<Promise<{ id: string }>, []>;
  let repository: jest.Mocked<IIdempotencyCoreRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let runCase: IdempotencyCoreRunCase;

  const storedKey = (
    status: IdempotencyStatusEnum,
    responseBody: string | null,
    fingerprint = requestFingerprint,
  ): IdempotencyKeyAggregate =>
    IdempotencyKeyAggregate.reconstitute({
      id: '7',
      scope: 'customer:101',
      key: 'key-1',
      requestFingerprint: fingerprint,
      status,
      responseBody,
    });

  beforeEach(() => {
    calls = [];
    command = {
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: '101',
      key: 'key-1',
      body: { sku: 'A-1', name: 'Lamp' },
    };
    work = jest.fn<Promise<{ id: string }>, []>();
    work.mockImplementation(() => {
      calls.push('work');

      return Promise.resolve({ id: '12' });
    });
    repository = {
      findByKey: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteExpired: jest.fn(),
    };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(storedKey(IdempotencyStatusEnum.IN_FLIGHT, null));
    });
    repository.update.mockImplementation((claim) => {
      calls.push('update');

      return Promise.resolve(claim);
    });
    repository.delete.mockImplementation(() => {
      calls.push('delete');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (transactionWork) => {
      calls.push('begin');

      const result = await transactionWork();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    runCase = new IdempotencyCoreRunCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('claims a new key with the fingerprint of the body, then does the work and completes the key in one transaction', async () => {
      const view = await runCase.execute(command, work);

      expect(view).toEqual({ response: { id: '12' }, isReplayed: false });
      expect(repository.insert).toHaveBeenCalledWith({
        scope: 'customer:101',
        key: 'key-1',
        requestFingerprint,
        status: 'in_flight',
        responseBody: null,
      });
      expect(repository.update.mock.calls[0][0].toSnapshot()).toEqual({
        id: '7',
        scope: 'customer:101',
        key: 'key-1',
        requestFingerprint,
        status: 'completed',
        responseBody: '{"id":"12"}',
      });
      expect(calls).toEqual(['insert', 'begin', 'work', 'update', 'commit']);
      expect(repository.findByKey).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('claims the key of a staff user in the staff scope', async () => {
      await runCase.execute(
        { ...command, actorType: ActorTypeEnum.STAFF_USER, actorId: '2' },
        work,
      );

      expect(repository.insert).toHaveBeenCalledWith(expect.objectContaining({ scope: 'staff:2' }));
    });

    it('answers a completed key with the same body from the store and does no work', async () => {
      repository.insert.mockResolvedValue(null);
      repository.findByKey.mockResolvedValue(
        storedKey(IdempotencyStatusEnum.COMPLETED, '{"id":"12","sku":"A-1"}'),
      );

      const view = await runCase.execute({ ...command, body: { name: 'Lamp', sku: 'A-1' } }, work);

      expect(view).toEqual({ response: { id: '12', sku: 'A-1' }, isReplayed: true });
      expect(repository.findByKey).toHaveBeenCalledWith({ scope: 'customer:101', key: 'key-1' });
      expect(work).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('refuses the key while the first request with the same body still runs', async () => {
      repository.insert.mockResolvedValue(null);
      repository.findByKey.mockResolvedValue(storedKey(IdempotencyStatusEnum.IN_FLIGHT, null));

      await expect(runCase.execute(command, work)).rejects.toMatchObject({
        code: 'IDEMPOTENCY_KEY_IN_FLIGHT',
        message: 'The request under this Idempotency-Key is still being processed, retry shortly',
      });
      expect(work).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { scope: 'customer:101', idempotencyKey: 'key-1' },
        'Idempotency key is in flight, the request is refused',
      );
    });

    it('refuses the key as in flight when its holder released it between the insert and the read', async () => {
      repository.insert.mockResolvedValue(null);
      repository.findByKey.mockResolvedValue(null);

      await expect(runCase.execute(command, work)).rejects.toMatchObject({
        code: 'IDEMPOTENCY_KEY_IN_FLIGHT',
      });
      expect(logger.info).toHaveBeenCalledWith(
        { scope: 'customer:101', idempotencyKey: 'key-1' },
        'Idempotency key is in flight, the request is refused',
      );
    });

    it('refuses a key that was used with another body', async () => {
      repository.insert.mockResolvedValue(null);
      repository.findByKey.mockResolvedValue(
        storedKey(IdempotencyStatusEnum.COMPLETED, '{"id":"12"}', 'another fingerprint'),
      );

      await expect(runCase.execute(command, work)).rejects.toMatchObject({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'The Idempotency-Key was already used with a different request body',
      });
      expect(work).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { scope: 'customer:101', idempotencyKey: 'key-1' },
        'Idempotency key reused with another body, the request is refused',
      );
    });

    it('lets an invalid key escape before touching the store', async () => {
      await expect(runCase.execute({ ...command, key: '' }, work)).rejects.toThrow(
        'IdempotencyKey.key is required',
      );
      expect(repository.insert).not.toHaveBeenCalled();
    });

    it('passes a failing claim through as is without reading the key', async () => {
      repository.insert.mockRejectedValue(new Error('deadlock'));

      await expect(runCase.execute(command, work)).rejects.toThrow('deadlock');
      expect(repository.findByKey).not.toHaveBeenCalled();
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('releases its claim after the rollback when the work fails, logs it and rethrows', async () => {
      work.mockRejectedValue(new Error('out of stock'));

      await expect(runCase.execute(command, work)).rejects.toThrow('out of stock');
      expect(calls).toEqual(['insert', 'begin', 'delete']);
      expect(repository.delete.mock.calls[0][0].id).toBe('7');
      expect(logger.info).toHaveBeenCalledWith(
        { scope: 'customer:101', idempotencyKey: 'key-1' },
        'Idempotency claim released',
      );
    });

    it('rolls the work back when the key is no longer claimed by this request', async () => {
      repository.update.mockResolvedValue(null);

      await expect(runCase.execute(command, work)).rejects.toThrow(
        'Idempotency key key-1 of customer:101 is no longer claimed by this request: the work is rolled back',
      );
      expect(calls).toEqual(['insert', 'begin', 'work', 'delete']);
    });

    it('rejects with the failure of the release when the claim cannot be released', async () => {
      work.mockRejectedValue(new Error('out of stock'));
      repository.delete.mockRejectedValue(new Error('connection lost'));

      await expect(runCase.execute(command, work)).rejects.toThrow('connection lost');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
