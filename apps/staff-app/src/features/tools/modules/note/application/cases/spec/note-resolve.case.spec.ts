import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { NoteAggregate, type INoteReconstitute } from '../../../domain';
import { NoteWriteService } from '../../services/note-write.service';
import { NoteResolveCase } from '../note-resolve.case';
import type { INoteRepositoryPort } from '../../../outbound';

describe('NoteResolveCase', () => {
  let record: INoteReconstitute;
  let repository: jest.Mocked<INoteRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let resolveCase: NoteResolveCase;

  beforeEach(() => {
    record = {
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
    };
    repository = {
      findOwned: jest.fn(),
      lockOwned: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.findOwned.mockResolvedValue(NoteAggregate.reconstitute(record));
    repository.update.mockImplementation((note) => {
      const { title, body, resolved } = note.toSnapshot();

      return Promise.resolve(
        NoteAggregate.reconstitute({ ...record, title, body, resolved, version: 4 }),
      );
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation((work) => work());
    logger = makePinoLoggerMock();
    resolveCase = new NoteResolveCase(
      new NoteWriteService(repository, transaction, logger),
      logger,
    );
  });

  describe('execute', () => {
    it('resolves the note of the author and answers it as stored', async () => {
      const view = await resolveCase.execute({
        noteId: '1',
        authorId: '7',
        expectedVersion: undefined,
      });

      expect(repository.findOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(view).toMatchObject({ id: '1', resolved: true, version: 4 });
    });

    it('logs the change after the commit', async () => {
      await resolveCase.execute({ noteId: '1', authorId: '7', expectedVersion: 3 });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '1', version: 4 }, 'Note resolved');
    });

    it('logs a no-op and writes nothing for a resolved note', async () => {
      repository.findOwned.mockResolvedValue(
        NoteAggregate.reconstitute({ ...record, resolved: true }),
      );

      const view = await resolveCase.execute({
        noteId: '1',
        authorId: '7',
        expectedVersion: undefined,
      });

      expect(view).toMatchObject({ resolved: true, version: 3 });
      expect(repository.update).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith({ id: '1', version: 3 }, 'Note resolve was a no-op');
    });

    it('refuses an expected version that is not the current one with VERSION_MISMATCH', async () => {
      await expect(
        resolveCase.execute({ noteId: '1', authorId: '7', expectedVersion: 2 }),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
