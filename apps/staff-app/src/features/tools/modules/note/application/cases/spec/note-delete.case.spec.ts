import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { NoteDeleteModel } from '../../../domain';
import { NoteDeleteCase } from '../note-delete.case';
import type { INoteDeleteRepositoryPort } from '../../../outbound';
import type { NoteAccessService } from '../../services/note-access.service';

describe('NoteDeleteCase', () => {
  let accessService: jest.Mocked<Pick<NoteAccessService, 'loadOwned'>>;
  let repository: jest.Mocked<INoteDeleteRepositoryPort>;
  let logger: PinoLoggerMock;
  let deleteCase: NoteDeleteCase;

  beforeEach(() => {
    accessService = { loadOwned: jest.fn() };
    accessService.loadOwned.mockResolvedValue(
      NoteDeleteModel.reconstitute({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Check the supplier',
        authorId: 'admin-1',
        resolved: true,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      }),
    );
    repository = { delete: jest.fn() };
    repository.delete.mockResolvedValue(true);
    logger = makePinoLoggerMock();
    deleteCase = new NoteDeleteCase(
      accessService as unknown as NoteAccessService,
      repository,
      logger,
    );
  });

  describe('execute', () => {
    it('deletes an owned note and logs its id', async () => {
      await expect(
        deleteCase.execute({ noteId: '7', authorId: 'admin-1', expectedVersion: undefined }),
      ).resolves.toBeUndefined();

      expect(accessService.loadOwned).toHaveBeenCalledWith(
        { noteId: '7', authorId: 'admin-1' },
        NoteDeleteModel.reconstitute,
      );
      expect(repository.delete).toHaveBeenCalledWith({ id: '7', versionAsRead: undefined });
      expect(logger.info).toHaveBeenCalledWith({ id: '7' }, 'Note deleted');
    });

    it('deletes nothing when the caller does not own the note', async () => {
      accessService.loadOwned.mockRejectedValue(new Error('not found'));

      await expect(
        deleteCase.execute({ noteId: '7', authorId: 'viewer-1', expectedVersion: undefined }),
      ).rejects.toThrow('not found');
      expect(repository.delete).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('logs nothing when the delete fails', async () => {
      repository.delete.mockRejectedValue(new Error('connection lost'));

      await expect(
        deleteCase.execute({ noteId: '7', authorId: 'admin-1', expectedVersion: undefined }),
      ).rejects.toThrow('connection lost');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('deletes under the version of If-Match', async () => {
      await deleteCase.execute({ noteId: '7', authorId: 'admin-1', expectedVersion: 3 });

      expect(repository.delete).toHaveBeenCalledWith({ id: '7', versionAsRead: 3 });
      expect(logger.info).toHaveBeenCalledWith({ id: '7' }, 'Note deleted');
    });

    it('refuses a stale If-Match with VERSION_MISMATCH and deletes nothing', async () => {
      await expect(
        deleteCase.execute({ noteId: '7', authorId: 'admin-1', expectedVersion: 2 }),
      ).rejects.toThrow(expect.objectContaining({ code: 'VERSION_MISMATCH' }) as Error);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('refuses with VERSION_MISMATCH when the note changed before the delete', async () => {
      repository.delete.mockResolvedValue(false);
      accessService.loadOwned.mockResolvedValueOnce(
        NoteDeleteModel.reconstitute({
          id: '7',
          subjectType: 'product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Check the supplier',
          authorId: 'admin-1',
          resolved: true,
          version: 3,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
      );
      accessService.loadOwned.mockResolvedValueOnce(
        NoteDeleteModel.reconstitute({
          id: '7',
          subjectType: 'product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Check the supplier',
          authorId: 'admin-1',
          resolved: true,
          version: 4,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
      );

      await expect(
        deleteCase.execute({ noteId: '7', authorId: 'admin-1', expectedVersion: 3 }),
      ).rejects.toThrow(
        expect.objectContaining({
          code: 'VERSION_MISMATCH',
          details: { currentVersion: 4 },
        }) as Error,
      );
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
