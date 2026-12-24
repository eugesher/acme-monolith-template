import { NoteGetListCase } from '../note-get-list.case';
import type { INoteReadRepositoryPort, INoteSummaryView } from '../../../outbound';

describe('NoteGetListCase', () => {
  let note: INoteSummaryView;
  let readRepository: jest.Mocked<INoteReadRepositoryPort>;
  let getListCase: NoteGetListCase;

  beforeEach(() => {
    note = {
      id: '1',
      subjectType: 'order',
      subjectId: '600',
      title: 'Delivery',
      authorId: '7',
      resolved: false,
      version: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), listRevisions: jest.fn(), findOwned: jest.fn() };
    readRepository.list.mockResolvedValue([[note], 41]);
    getListCase = new NoteGetListCase(readRepository);
  });

  describe('execute', () => {
    it('answers a page of the notes of the author, filtered as asked', async () => {
      const page = await getListCase.execute({
        page: 2,
        limit: 20,
        subjectType: 'order',
        subjectId: '600',
        resolved: false,
        authorId: '7',
      });

      expect(readRepository.list).toHaveBeenCalledWith({
        limit: 20,
        offset: 20,
        subjectType: 'order',
        subjectId: '600',
        resolved: false,
        authorId: '7',
      });
      expect(page).toEqual({
        page: 2,
        limit: 20,
        count: 1,
        pageCount: 3,
        total: 41,
        data: [note],
      });
    });

    it.each([
      ['defaults an absent window', undefined, undefined, { limit: 20, offset: 0 }],
      ['caps the limit at 100', 1, 500, { limit: 100, offset: 0 }],
    ])('%s', async (_case, page, limit, pageWindow) => {
      await getListCase.execute({
        page,
        limit,
        subjectType: undefined,
        subjectId: undefined,
        resolved: undefined,
        authorId: '7',
      });

      expect(readRepository.list).toHaveBeenCalledWith({
        ...pageWindow,
        subjectType: undefined,
        subjectId: undefined,
        resolved: undefined,
        authorId: '7',
      });
    });
  });
});
