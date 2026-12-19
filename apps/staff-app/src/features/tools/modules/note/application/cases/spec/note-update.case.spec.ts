import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { NoteUpdateModel } from '../../../domain';
import { NoteUpdateCase } from '../note-update.case';
import type { INoteUpdateRepositoryPort } from '../../../outbound';
import type { NoteWriteService } from '../../services/note-write.service';

describe('NoteUpdateCase', () => {
  let writeService: jest.Mocked<Pick<NoteWriteService, 'write'>>;
  let repository: jest.Mocked<INoteUpdateRepositoryPort>;
  let logger: PinoLoggerMock;
  let updateCase: NoteUpdateCase;

  beforeEach(() => {
    writeService = { write: jest.fn() };
    writeService.write.mockResolvedValue({
      note: NoteUpdateModel.reconstitute({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Supplier confirmed',
        authorId: '2',
        resolved: false,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      }),
      answer: true,
    });
    repository = { insertRevision: jest.fn() };
    repository.insertRevision.mockResolvedValue(undefined);
    logger = makePinoLoggerMock();
    updateCase = new NoteUpdateCase(
      writeService as unknown as NoteWriteService,
      repository,
      logger,
    );
  });

  describe('execute', () => {
    it('updates through the write service and answers the stored note', async () => {
      const view = await updateCase.execute({
        noteId: '7',
        title: undefined,
        body: 'Supplier confirmed',
        authorId: '2',
        expectedVersion: 2,
      });

      expect(writeService.write).toHaveBeenCalledWith(
        { noteId: '7', authorId: '2', expectedVersion: 2 },
        NoteUpdateModel.reconstitute,
        expect.any(Function),
        expect.any(Function),
      );
      expect(view).toEqual({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Supplier confirmed',
        authorId: '2',
        resolved: false,
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
      expect(logger.info).toHaveBeenCalledWith(
        { id: '7', authorId: '2', version: 3 },
        'Note updated',
      );
    });

    it('answers a note that did not change and logs a no-op', async () => {
      writeService.write.mockResolvedValue({
        note: NoteUpdateModel.reconstitute({
          id: '7',
          subjectType: 'product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Supplier confirmed',
          authorId: '2',
          resolved: false,
          version: 3,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-03T00:00:00.000Z'),
        }),
        answer: false,
      });

      const view = await updateCase.execute({
        noteId: '7',
        title: undefined,
        body: undefined,
        authorId: '2',
        expectedVersion: undefined,
      });

      expect(view.version).toBe(3);
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '7', authorId: '2', version: 3 },
        'Note update was a no-op',
      );
    });

    it('logs nothing when the write fails', async () => {
      writeService.write.mockRejectedValue(new Error('NOTE_RESOLVED'));

      await expect(
        updateCase.execute({
          noteId: '7',
          title: undefined,
          body: 'Supplier confirmed',
          authorId: '2',
          expectedVersion: undefined,
        }),
      ).rejects.toThrow('NOTE_RESOLVED');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('hands the write service a change of the note and a step that inserts its revision', async () => {
      const note = NoteUpdateModel.reconstitute({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Check the supplier',
        authorId: '2',
        resolved: false,
        version: 2,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      });

      await updateCase.execute({
        noteId: '7',
        title: 'Supplier call',
        body: 'Supplier confirmed',
        authorId: '2',
        expectedVersion: undefined,
      });

      const [, , mutate, afterUpdate] = writeService.write.mock.calls[0] as unknown as [
        unknown,
        unknown,
        (note: NoteUpdateModel) => unknown,
        (note: NoteUpdateModel) => Promise<void>,
      ];

      const answer = mutate(note);

      await CorrelationContextHelper.run(
        () => afterUpdate(note),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      expect(answer).toBe(true);
      expect(repository.insertRevision).toHaveBeenCalledWith({
        noteId: '7',
        noteVersion: 3,
        titleBefore: 'Customer call',
        titleAfter: 'Supplier call',
        bodyBefore: 'Check the supplier',
        bodyAfter: 'Supplier confirmed',
        editorId: '2',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
      });
    });
  });
});
