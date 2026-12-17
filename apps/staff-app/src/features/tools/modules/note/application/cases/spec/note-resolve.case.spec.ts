import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { NoteResolveModel } from '../../../domain';
import { NoteResolveCase } from '../note-resolve.case';
import type { NoteWriteService } from '../../services/note-write.service';

describe('NoteResolveCase', () => {
  let writeService: jest.Mocked<Pick<NoteWriteService, 'write'>>;
  let logger: PinoLoggerMock;
  let resolveCase: NoteResolveCase;

  beforeEach(() => {
    writeService = { write: jest.fn() };
    writeService.write.mockResolvedValue({
      note: NoteResolveModel.reconstitute({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Supplier confirmed',
        authorId: '2',
        resolved: true,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      }),
      answer: true,
    });
    logger = makePinoLoggerMock();
    resolveCase = new NoteResolveCase(writeService as unknown as NoteWriteService, logger);
  });

  describe('execute', () => {
    it('resolves through the write service and answers the stored note', async () => {
      const view = await resolveCase.execute({ noteId: '7', authorId: '2', expectedVersion: 2 });

      expect(writeService.write).toHaveBeenCalledWith(
        { noteId: '7', authorId: '2', expectedVersion: 2 },
        NoteResolveModel.reconstitute,
        expect.any(Function),
      );
      expect(view).toEqual({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Supplier confirmed',
        authorId: '2',
        resolved: true,
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '7', version: 3 }, 'Note resolved');
    });

    it('answers a note that was already resolved and logs a no-op', async () => {
      writeService.write.mockResolvedValue({
        note: NoteResolveModel.reconstitute({
          id: '7',
          subjectType: 'product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Supplier confirmed',
          authorId: '2',
          resolved: true,
          version: 3,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-03T00:00:00.000Z'),
        }),
        answer: false,
      });

      const view = await resolveCase.execute({
        noteId: '7',
        authorId: '2',
        expectedVersion: undefined,
      });

      expect(view.resolved).toBe(true);
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith({ id: '7', version: 3 }, 'Note resolve was a no-op');
    });

    it('logs nothing when the write fails', async () => {
      writeService.write.mockRejectedValue(new Error('NOTE_NOT_FOUND'));

      await expect(
        resolveCase.execute({ noteId: '7', authorId: '2', expectedVersion: undefined }),
      ).rejects.toThrow('NOTE_NOT_FOUND');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('hands the write service a change that resolves the note', async () => {
      const note = NoteResolveModel.reconstitute({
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
      });

      await resolveCase.execute({ noteId: '7', authorId: '2', expectedVersion: undefined });

      const [, , mutate] = writeService.write.mock.calls[0] as [
        unknown,
        unknown,
        (note: NoteResolveModel) => unknown,
        unknown?,
      ];

      const answer = mutate(note);

      expect(answer).toBe(true);
      expect(note.toSnapshot().resolved).toBe(true);
    });
  });
});
