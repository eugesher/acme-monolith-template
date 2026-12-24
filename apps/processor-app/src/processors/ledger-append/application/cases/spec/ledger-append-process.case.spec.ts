import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { LedgerEntryAggregate } from '../../../domain';
import { LedgerAppendProcessCase } from '../ledger-append-process.case';
import type { ILedgerAppendRepositoryPort } from '../../../outbound';
import type { ILedgerAppendProcessCommand } from '../../types';

describe('LedgerAppendProcessCase', () => {
  let command: ILedgerAppendProcessCommand;
  let ledgerEntry: LedgerEntryAggregate;
  let repository: jest.Mocked<ILedgerAppendRepositoryPort>;
  let logger: PinoLoggerMock;
  let processCase: LedgerAppendProcessCase;

  beforeEach(() => {
    command = {
      operationKey: ' product-archived:12:2 ',
      subjectType: 'product',
      subjectId: '12',
      action: 'product-archived',
      actorType: 'staff-user',
      actorId: '2',
      payload: { previousStatus: 'active' },
      occurredAt: '2026-01-01T03:00:00+03:00',
    };
    ledgerEntry = LedgerEntryAggregate.reconstitute({
      id: '4210',
      operationKey: 'product-archived:12:2',
    });
    repository = { insert: jest.fn(), findByOperationKey: jest.fn() };
    repository.insert.mockResolvedValue(ledgerEntry);
    repository.findByOperationKey.mockResolvedValue(ledgerEntry);
    logger = makePinoLoggerMock();
    processCase = new LedgerAppendProcessCase(repository, logger);
  });

  describe('execute', () => {
    it('appends the entry and logs the start and the result', async () => {
      await processCase.execute(command);

      expect(repository.insert).toHaveBeenCalledWith({
        operationKey: 'product-archived:12:2',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-archived',
        actorType: 'staff-user',
        actorId: '2',
        payload: { previousStatus: 'active' },
        occurredAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      expect(repository.findByOperationKey).not.toHaveBeenCalled();
      expect(logger.info.mock.calls).toEqual([
        [
          { operationKey: ' product-archived:12:2 ', action: 'product-archived' },
          'Ledger record received',
        ],
        [{ id: '4210', operationKey: 'product-archived:12:2' }, 'Ledger record appended'],
      ]);
    });

    it('logs a record the ledger already holds as already appended, without an error', async () => {
      repository.insert.mockResolvedValue(null);

      await processCase.execute(command);

      expect(repository.findByOperationKey).toHaveBeenCalledWith('product-archived:12:2');
      expect(logger.info).toHaveBeenCalledTimes(2);
      expect(logger.info).toHaveBeenLastCalledWith(
        { id: '4210', operationKey: 'product-archived:12:2' },
        'Ledger record already appended',
      );
    });

    it('refuses an instant without a zone before touching storage', async () => {
      await expect(
        processCase.execute({ ...command, occurredAt: '2026-01-01T00:00:00' }),
      ).rejects.toMatchObject({
        code: 'LEDGER_APPEND_INSTANT_INVALID',
        message:
          'occurredAt must be an ISO-8601 instant with an explicit timezone offset, got 2026-01-01T00:00:00',
      });
      expect(repository.insert).not.toHaveBeenCalled();
    });

    it('passes a failing append through, so Bull retries the job', async () => {
      repository.insert.mockRejectedValue(new Error('deadlock'));

      await expect(processCase.execute(command)).rejects.toThrow('deadlock');
      expect(logger.info).toHaveBeenCalledTimes(1);
    });
  });
});
