import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { NoteAggregate, type INoteReconstitute } from '../../../domain';
import { NoteWriteService } from '../note-write.service';
import type { INoteRepositoryPort } from '../../../outbound';

describe('NoteWriteService', () => {
  let calls: string[];
  let record: INoteReconstitute;
  let changedRecord: INoteReconstitute;
  let repository: jest.Mocked<INoteRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let announce: jest.Mock;
  let writeService: NoteWriteService;

  beforeEach(() => {
    calls = [];
    record = {
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Lamp',
      body: 'Call before delivery',
      authorId: '7',
      resolved: false,
      version: 3,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    changedRecord = {
      ...record,
      title: 'Desk lamp',
      version: 4,
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    };
    repository = {
      findOwned: jest.fn(),
      lockOwned: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.findOwned.mockImplementation(() => {
      calls.push('findOwned');

      return Promise.resolve(NoteAggregate.reconstitute(record));
    });
    repository.update.mockImplementation(() => {
      calls.push('update');

      return Promise.resolve(NoteAggregate.reconstitute(changedRecord));
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    announce = jest.fn().mockResolvedValue(undefined);
    writeService = new NoteWriteService(repository, transaction, logger);
  });

  describe('write', () => {
    it('reads the note, then writes the change in a transaction and answers both states', async () => {
      const writeView = await writeService.write(
        { noteId: '1', authorId: '7', expectedVersion: undefined },
        (note) => note.update({ title: 'Desk lamp', body: undefined, editorId: '7' }),
        announce,
      );

      expect(repository.findOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(calls).toEqual(['findOwned', 'begin', 'update', 'commit']);
      expect(repository.update.mock.calls[0][0].toSnapshot()).toMatchObject({
        title: 'Desk lamp',
        version: 3,
      });
      expect(writeView.isChanged).toBe(true);
      expect(writeView.previous).toMatchObject({ title: 'Lamp', version: 3 });
      expect(writeView.note).toMatchObject({
        title: 'Desk lamp',
        version: 4,
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
    });

    it('announces the change only after the commit', async () => {
      const writeView = await writeService.write(
        { noteId: '1', authorId: '7', expectedVersion: undefined },
        (note) => note.update({ title: 'Desk lamp', body: undefined, editorId: '7' }),
        announce,
      );

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(announce).not.toHaveBeenCalled();

      await hook();

      expect(announce).toHaveBeenCalledWith(writeView);
    });

    it('writes and announces nothing when nothing changed', async () => {
      const writeView = await writeService.write(
        { noteId: '1', authorId: '7', expectedVersion: 3 },
        (note) => note.update({ title: 'Lamp', body: undefined, editorId: '7' }),
        announce,
      );

      expect(writeView.isChanged).toBe(false);
      expect(writeView.note).toEqual(writeView.previous);
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('repeats a lost race on a fresh read and announces once', async () => {
      repository.update.mockResolvedValueOnce(null);

      const writeView = await writeService.write(
        { noteId: '1', authorId: '7', expectedVersion: undefined },
        (note) => note.update({ title: 'Desk lamp', body: undefined, editorId: '7' }),
        announce,
      );

      expect(writeView.isChanged).toBe(true);
      expect(calls).toEqual([
        'findOwned',
        'begin',
        'commit',
        'findOwned',
        'findOwned',
        'begin',
        'update',
        'commit',
      ]);
      expect(transaction.afterCommit).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '1', version: 3, attempt: 1, maxAttempts: 5 },
        'Note write conflict — retrying with a fresh read',
      );
    });

    it('refuses with VERSION_CONFLICT after five lost races and logs a warning', async () => {
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { noteId: '1', authorId: '7', expectedVersion: undefined },
          (note) => note.update({ title: 'Desk lamp', body: undefined, editorId: '7' }),
          announce,
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
        message: 'Note 1 write lost the optimistic race after 5 attempts',
        details: { currentVersion: 3 },
      });
      expect(repository.update).toHaveBeenCalledTimes(5);
      expect(logger.warn).toHaveBeenCalledWith(
        { id: '1', attempts: 5, maxAttempts: 5 },
        'Note write conflict exhausted retry budget',
      );
    });

    it('makes one attempt for an expected version and refuses a lost race with VERSION_MISMATCH', async () => {
      repository.findOwned
        .mockResolvedValueOnce(NoteAggregate.reconstitute(record))
        .mockResolvedValueOnce(NoteAggregate.reconstitute(changedRecord));
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { noteId: '1', authorId: '7', expectedVersion: 3 },
          (note) => note.update({ title: 'Floor lamp', body: undefined, editorId: '7' }),
          announce,
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Note 1: the If-Match version does not match the current version 4',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('refuses an expected version that is not the current one before it changes anything', async () => {
      const mutate = jest.fn();

      await expect(
        writeService.write({ noteId: '1', authorId: '7', expectedVersion: 2 }, mutate, announce),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(mutate).not.toHaveBeenCalled();
      expect(transaction.run).not.toHaveBeenCalled();
    });

    it('refuses an unknown note with NOTE_NOT_FOUND', async () => {
      repository.findOwned.mockResolvedValue(null);

      await expect(
        writeService.write(
          { noteId: '999', authorId: '7', expectedVersion: undefined },
          jest.fn(),
          announce,
        ),
      ).rejects.toMatchObject({
        code: 'NOTE_NOT_FOUND',
        message: 'Note 999 was not found',
      });
    });

    it('refuses with NOTE_NOT_FOUND when the note is gone after a lost race', async () => {
      repository.findOwned
        .mockResolvedValueOnce(NoteAggregate.reconstitute(record))
        .mockResolvedValueOnce(null);
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { noteId: '1', authorId: '7', expectedVersion: undefined },
          (note) => note.update({ title: 'Desk lamp', body: undefined, editorId: '7' }),
          announce,
        ),
      ).rejects.toMatchObject({ code: 'NOTE_NOT_FOUND' });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('does not repeat a refusal of the note itself', async () => {
      await expect(
        writeService.write(
          { noteId: '1', authorId: '7', expectedVersion: undefined },
          (note) => note.update({ title: undefined, body: ' ', editorId: '7' }),
          announce,
        ),
      ).rejects.toMatchObject({ code: 'NOTE_BODY_INVALID' });
      expect(calls).toEqual(['findOwned', 'begin']);
    });
  });
});
