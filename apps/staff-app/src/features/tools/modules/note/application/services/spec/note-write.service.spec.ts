import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { NoteUpdateModel, type INoteReconstitute } from '../../../domain';
import { NoteWriteService } from '../note-write.service';
import type { INoteTransactionPort, INoteWriteRepositoryPort } from '../../../outbound';
import type { NoteAccessService } from '../note-access.service';

describe('NoteWriteService', () => {
  let calls: string[];
  let accessService: jest.Mocked<Pick<NoteAccessService, 'loadOwned'>>;
  let repository: jest.Mocked<INoteWriteRepositoryPort>;
  let transaction: jest.Mocked<INoteTransactionPort>;
  let logger: PinoLoggerMock;
  let service: NoteWriteService;

  beforeEach(() => {
    calls = [];
    accessService = { loadOwned: jest.fn() };
    accessService.loadOwned
      .mockImplementation(
        (_command: unknown, reconstitute: (record: INoteReconstitute) => unknown) => {
          calls.push('loadOwned');

          return Promise.resolve(
            reconstitute({
              id: '7',
              subjectType: 'product',
              subjectId: '42',
              title: 'Supplier call',
              body: 'Check the supplier',
              authorId: '2',
              resolved: false,
              version: 4,
              createdAt: new Date('2026-01-01T00:00:00.000Z'),
              updatedAt: new Date('2026-01-03T00:00:00.000Z'),
            }),
          );
        },
      )
      .mockImplementationOnce(
        (_command: unknown, reconstitute: (record: INoteReconstitute) => unknown) => {
          calls.push('loadOwned');

          return Promise.resolve(
            reconstitute({
              id: '7',
              subjectType: 'product',
              subjectId: '42',
              title: 'Customer call',
              body: 'Check the supplier',
              authorId: '2',
              resolved: false,
              version: 3,
              createdAt: new Date('2026-01-01T00:00:00.000Z'),
              updatedAt: new Date('2026-01-01T00:00:00.000Z'),
            }),
          );
        },
      );
    repository = { update: jest.fn() };
    repository.update.mockImplementation(() => {
      calls.push('update');

      return Promise.resolve(true);
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    service = new NoteWriteService(
      accessService as unknown as NoteAccessService,
      repository,
      transaction,
      5,
      logger,
    );
  });

  describe('write', () => {
    it('saves the change against the version as read and answers the stored note with the answer of the change', async () => {
      const written = await service.write(
        { noteId: '7', authorId: '2', expectedVersion: undefined },
        NoteUpdateModel.reconstitute,
        (note) => note.update({ title: 'Supplier call', body: undefined }),
      );

      expect(accessService.loadOwned).toHaveBeenNthCalledWith(
        1,
        { noteId: '7', authorId: '2' },
        NoteUpdateModel.reconstitute,
      );
      expect(repository.update).toHaveBeenCalledWith({
        id: '7',
        versionAsRead: 3,
        title: 'Supplier call',
        body: 'Check the supplier',
        resolved: false,
        version: 4,
      });
      expect(accessService.loadOwned).toHaveBeenNthCalledWith(
        2,
        { noteId: '7', authorId: '2' },
        NoteUpdateModel.reconstitute,
      );
      expect(written.note.toSnapshot().updatedAt).toBe('2026-01-03T00:00:00.000Z');
      expect(written.answer).toBe(true);
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('updates, runs the step after the update and reads the note back inside one transaction', async () => {
      const afterUpdate = jest.fn();

      afterUpdate.mockImplementation(() => {
        calls.push('afterUpdate');

        return Promise.resolve();
      });

      await service.write(
        { noteId: '7', authorId: '2', expectedVersion: undefined },
        NoteUpdateModel.reconstitute,
        (note) => note.update({ title: 'Supplier call', body: undefined }),
        afterUpdate,
      );

      const [[changedNote]] = afterUpdate.mock.calls as [[NoteUpdateModel]];

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['loadOwned', 'begin', 'update', 'afterUpdate', 'loadOwned', 'commit']);
      expect(changedNote.version).toBe(4);
    });

    it('rolls back when the step after the update refuses', async () => {
      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: undefined },
          NoteUpdateModel.reconstitute,
          (note) => note.update({ title: 'Supplier call', body: undefined }),
          () => Promise.reject(new Error('refused')),
        ),
      ).rejects.toThrow('refused');
      expect(calls).toEqual(['loadOwned', 'begin', 'update']);
    });

    it('skips the step after the update when the write lost the race', async () => {
      const afterUpdate = jest.fn();

      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: 3 },
          NoteUpdateModel.reconstitute,
          (note) => note.update({ title: 'Supplier call', body: undefined }),
          afterUpdate,
        ),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH' });
      expect(afterUpdate).not.toHaveBeenCalled();
    });

    it('writes nothing when the change leaves the version as read', async () => {
      const afterUpdate = jest.fn();
      const written = await service.write(
        { noteId: '7', authorId: '2', expectedVersion: 3 },
        NoteUpdateModel.reconstitute,
        (note) => note.update({ title: 'Customer call', body: undefined }),
        afterUpdate,
      );

      expect(calls).toEqual(['loadOwned']);
      expect(afterUpdate).not.toHaveBeenCalled();
      expect(written.note.version).toBe(3);
      expect(written.answer).toBe(false);
    });

    it('retries a lost race with a fresh read and logs the retry', async () => {
      repository.update.mockResolvedValueOnce(false);

      const written = await service.write(
        { noteId: '7', authorId: '2', expectedVersion: undefined },
        NoteUpdateModel.reconstitute,
        (note) => note.update({ title: 'Third name', body: undefined }),
      );

      expect(transaction.run).toHaveBeenCalledTimes(2);
      expect(repository.update).toHaveBeenCalledTimes(2);
      expect(repository.update).toHaveBeenLastCalledWith(
        expect.objectContaining({ versionAsRead: 4, version: 5 }),
      );
      expect(written.answer).toBe(true);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '7', version: 4, attempt: 1, maxAttempts: 5 },
        'Note write conflict — retrying with a fresh read',
      );
    });

    it('refuses with VERSION_CONFLICT once the budget is spent and logs a warning', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: undefined },
          NoteUpdateModel.reconstitute,
          (note) => note.update({ title: 'Third name', body: undefined }),
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
        message: 'Note 7 write lost the optimistic race after 5 attempts',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(5);
      expect(logger.warn).toHaveBeenCalledWith(
        { id: '7', attempts: 5, maxAttempts: 5 },
        'Note write conflict exhausted retry budget',
      );
    });

    it('makes one attempt when the caller pinned a version and refuses a lost race with VERSION_MISMATCH', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: 3 },
          NoteUpdateModel.reconstitute,
          (note) => note.update({ title: 'Supplier call', body: undefined }),
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Note 7: the If-Match version does not match the current version 4',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('refuses a pinned version that is not the current one before changing anything', async () => {
      const mutate = jest.fn();

      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: 2 },
          NoteUpdateModel.reconstitute,
          mutate,
        ),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(mutate).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('does not retry a domain refusal', async () => {
      await expect(
        service.write(
          { noteId: '7', authorId: '2', expectedVersion: undefined },
          NoteUpdateModel.reconstitute,
          (note) => note.update({ title: undefined, body: ' ' }),
        ),
      ).rejects.toMatchObject({ code: 'NOTE_BODY_INVALID' });
      expect(calls).toEqual(['loadOwned']);
    });

    it.each([
      ['after a lost race', false],
      ['after a saved change', true],
    ])(
      'passes on the refusal of the access service when the note vanished %s',
      async (_case, isUpdated) => {
        repository.update.mockImplementation(() => {
          accessService.loadOwned.mockRejectedValue(new Error('NOTE_NOT_FOUND'));

          return Promise.resolve(isUpdated);
        });

        await expect(
          service.write(
            { noteId: '7', authorId: '2', expectedVersion: undefined },
            NoteUpdateModel.reconstitute,
            (note) => note.update({ title: 'Supplier call', body: undefined }),
          ),
        ).rejects.toThrow('NOTE_NOT_FOUND');
        expect(repository.update).toHaveBeenCalledTimes(1);
      },
    );
  });
});
