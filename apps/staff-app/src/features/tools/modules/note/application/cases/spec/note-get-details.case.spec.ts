import { NoteGetDetailsCase } from '../note-get-details.case';
import type { INoteReadRepositoryPort, INoteView } from '../../../outbound';

describe('NoteGetDetailsCase', () => {
  let note: INoteView;
  let readRepository: jest.Mocked<INoteReadRepositoryPort>;
  let getDetailsCase: NoteGetDetailsCase;

  beforeEach(() => {
    note = {
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Delivery',
      body: 'Call before delivery',
      authorId: '7',
      resolved: false,
      version: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), listRevisions: jest.fn(), findOwned: jest.fn() };
    readRepository.findOwned.mockResolvedValue(note);
    getDetailsCase = new NoteGetDetailsCase(readRepository);
  });

  describe('execute', () => {
    it('answers the note of the author', async () => {
      const view = await getDetailsCase.execute({ noteId: '1', authorId: '7' });

      expect(readRepository.findOwned).toHaveBeenCalledWith({ noteId: '1', authorId: '7' });
      expect(view).toBe(note);
    });

    it('refuses an unknown note with NOTE_NOT_FOUND', async () => {
      readRepository.findOwned.mockResolvedValue(null);

      await expect(getDetailsCase.execute({ noteId: '999', authorId: '7' })).rejects.toMatchObject({
        code: 'NOTE_NOT_FOUND',
        message: 'Note 999 was not found',
      });
    });
  });
});
