import { NoteResolveModel } from '../note-resolve.model';

describe('NoteResolveModel', () => {
  describe('resolve', () => {
    it('resolves the note, bumps the version and answers true', () => {
      const note = NoteResolveModel.reconstitute({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Check the supplier',
        authorId: 'admin-1',
        resolved: false,
        version: 2,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const isResolved = note.resolve();

      expect(isResolved).toBe(true);
      expect(note.toSnapshot().resolved).toBe(true);
      expect(note.version).toBe(3);
    });

    it('changes nothing and answers false for a resolved note', () => {
      const note = NoteResolveModel.reconstitute({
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
      });

      const isResolved = note.resolve();

      expect(isResolved).toBe(false);
      expect(note.version).toBe(3);
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id and the version of the resolved note', () => {
      const note = NoteResolveModel.reconstitute({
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
      });

      expect(note.toLoggerPayload()).toEqual({ id: '7', version: 3 });
    });
  });
});
