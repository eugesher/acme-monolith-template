import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { NoteAggregate, type INoteReconstitute } from '../../../domain';
import { NoteWriteService } from '../../services/note-write.service';
import { NoteUpdateCase } from '../note-update.case';
import type { INoteRepositoryPort } from '../../../outbound';

describe('NoteUpdateCase', () => {
  let record: INoteReconstitute;
  let repository: jest.Mocked<INoteRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let updateCase: NoteUpdateCase;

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
    updateCase = new NoteUpdateCase(new NoteWriteService(repository, transaction, logger), logger);
  });

  describe('execute', () => {
    it('updates the note of the author and answers it as stored', async () => {
      const view = await updateCase.execute({
        noteId: '1',
        title: ' Address ',
        body: undefined,
        authorId: '7',
        expectedVersion: undefined,
      });

      expect(repository.findOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(view).toMatchObject({
        id: '1',
        title: 'Address',
        body: 'Call before delivery',
        version: 4,
      });
    });

    it('names the author as the editor of the revision', async () => {
      await updateCase.execute({
        noteId: '1',
        title: undefined,
        body: 'Back door',
        authorId: '7',
        expectedVersion: 3,
      });

      expect(repository.update.mock.calls[0][0].pendingChanges).toEqual({
        titleBefore: 'Delivery',
        titleAfter: 'Delivery',
        bodyBefore: 'Call before delivery',
        bodyAfter: 'Back door',
        editorId: '7',
      });
    });

    it('logs the change after the commit', async () => {
      await updateCase.execute({
        noteId: '1',
        title: 'Address',
        body: undefined,
        authorId: '7',
        expectedVersion: undefined,
      });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith(
        { id: '1', authorId: '7', version: 4 },
        'Note updated',
      );
    });

    it('logs a no-op and writes nothing when nothing changes', async () => {
      const view = await updateCase.execute({
        noteId: '1',
        title: 'Delivery',
        body: undefined,
        authorId: '7',
        expectedVersion: undefined,
      });

      expect(view).toMatchObject({ title: 'Delivery', version: 3 });
      expect(repository.update).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { id: '1', authorId: '7', version: 3 },
        'Note update was a no-op',
      );
    });

    it('refuses a resolved note with NOTE_RESOLVED', async () => {
      repository.findOwned.mockResolvedValue(
        NoteAggregate.reconstitute({ ...record, resolved: true }),
      );

      await expect(
        updateCase.execute({
          noteId: '1',
          title: 'Address',
          body: undefined,
          authorId: '7',
          expectedVersion: undefined,
        }),
      ).rejects.toMatchObject({ code: 'NOTE_RESOLVED' });
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
