import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { NoteAggregate } from '../../../domain';
import { NoteDeleteCase } from '../note-delete.case';
import type { INoteRepositoryPort } from '../../../outbound';

describe('NoteDeleteCase', () => {
  let calls: string[];
  let note: NoteAggregate;
  let repository: jest.Mocked<INoteRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let deleteCase: NoteDeleteCase;

  beforeEach(() => {
    calls = [];
    note = NoteAggregate.reconstitute({
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Delivery',
      body: 'Call before delivery',
      authorId: '7',
      resolved: false,
      version: 3,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    repository = {
      findOwned: jest.fn(),
      lockOwned: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.lockOwned.mockImplementation(() => {
      calls.push('lockOwned');

      return Promise.resolve(note);
    });
    repository.delete.mockImplementation(() => {
      calls.push('delete');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    deleteCase = new NoteDeleteCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it.each([
      ['no expected version', undefined],
      ['the current version', 3],
    ])('locks the note of the author, then deletes it, for %s', async (_case, expectedVersion) => {
      await deleteCase.execute({ noteId: '1', authorId: '7', expectedVersion });

      expect(calls).toEqual(['begin', 'lockOwned', 'delete', 'commit']);
      expect(repository.lockOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(repository.delete).toHaveBeenCalledWith(note);
    });

    it('logs the deletion after the commit', async () => {
      await deleteCase.execute({ noteId: '1', authorId: '7', expectedVersion: undefined });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '1' }, 'Note deleted');
    });

    it('refuses an unknown note with NOTE_NOT_FOUND', async () => {
      repository.lockOwned.mockResolvedValue(null);

      await expect(
        deleteCase.execute({ noteId: '999', authorId: '7', expectedVersion: undefined }),
      ).rejects.toMatchObject({ code: 'NOTE_NOT_FOUND', message: 'Note 999 was not found' });
      expect(repository.delete).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses an expected version that is not the current one with VERSION_MISMATCH', async () => {
      await expect(
        deleteCase.execute({ noteId: '1', authorId: '7', expectedVersion: 2 }),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(repository.delete).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
