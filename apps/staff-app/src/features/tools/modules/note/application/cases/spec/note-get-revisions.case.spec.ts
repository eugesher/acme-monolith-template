import { NoteGetRevisionsCase } from '../note-get-revisions.case';
import type { INoteReadRepositoryPort, INoteRevisionView } from '../../../outbound';

describe('NoteGetRevisionsCase', () => {
  let revision: INoteRevisionView;
  let readRepository: jest.Mocked<INoteReadRepositoryPort>;
  let getRevisionsCase: NoteGetRevisionsCase;

  beforeEach(() => {
    revision = {
      id: '5',
      noteId: '1',
      noteVersion: 2,
      titleBefore: 'Delivery',
      titleAfter: 'Address',
      bodyBefore: 'Call before delivery',
      bodyAfter: 'Back door',
      editorId: '7',
      correlationId: 'correlation-1',
      recordedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), listRevisions: jest.fn(), findOwned: jest.fn() };
    readRepository.findOwned.mockResolvedValue({
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Address',
      body: 'Back door',
      authorId: '7',
      resolved: false,
      version: 2,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    readRepository.listRevisions.mockResolvedValue([[revision], 21]);
    getRevisionsCase = new NoteGetRevisionsCase(readRepository);
  });

  describe('execute', () => {
    it('answers a page of the revisions of a note of the author', async () => {
      const page = await getRevisionsCase.execute({
        page: undefined,
        limit: undefined,
        noteId: '1',
        authorId: '7',
      });

      expect(readRepository.findOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(readRepository.listRevisions).toHaveBeenCalledWith({
        limit: 20,
        offset: 0,
        noteId: '1',
      });
      expect(page).toEqual({
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 2,
        total: 21,
        data: [revision],
      });
    });

    it('refuses an unknown note with NOTE_NOT_FOUND and reads no revisions', async () => {
      readRepository.findOwned.mockResolvedValue(null);

      await expect(
        getRevisionsCase.execute({ page: 1, limit: 20, noteId: '999', authorId: '7' }),
      ).rejects.toMatchObject({ code: 'NOTE_NOT_FOUND', message: 'Note 999 was not found' });
      expect(readRepository.listRevisions).not.toHaveBeenCalled();
    });
  });
});
