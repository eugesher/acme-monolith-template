import { TagGetManyCase } from '../tag-get-many.case';
import type { ITagReadRepositoryPort, ITagView } from '../../../outbound';

describe('TagGetManyCase', () => {
  let tag: ITagView;
  let readRepository: jest.Mocked<ITagReadRepositoryPort>;
  let getManyCase: TagGetManyCase;

  beforeEach(() => {
    tag = {
      id: '300',
      name: 'fragile',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    readRepository.list.mockResolvedValue([[tag], 41]);
    getManyCase = new TagGetManyCase(readRepository);
  });

  describe('execute', () => {
    it('answers a page of tags', async () => {
      const page = await getManyCase.execute({ page: 2, limit: 20 });

      expect(readRepository.list).toHaveBeenCalledWith({ limit: 20, offset: 20 });
      expect(page).toEqual({
        page: 2,
        limit: 20,
        count: 1,
        pageCount: 3,
        total: 41,
        data: [tag],
      });
    });

    it.each([
      ['defaults an absent window', undefined, undefined, { limit: 20, offset: 0 }],
      ['caps the limit at 100', 1, 500, { limit: 100, offset: 0 }],
    ])('%s', async (_case, page, limit, pageWindow) => {
      await getManyCase.execute({ page, limit });

      expect(readRepository.list).toHaveBeenCalledWith(pageWindow);
    });
  });
});
