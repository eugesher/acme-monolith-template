import { TagGetOneCase } from '../tag-get-one.case';
import type { ITagReadRepositoryPort, ITagView } from '../../../outbound';

describe('TagGetOneCase', () => {
  let tag: ITagView;
  let readRepository: jest.Mocked<ITagReadRepositoryPort>;
  let getOneCase: TagGetOneCase;

  beforeEach(() => {
    tag = {
      id: '300',
      name: 'fragile',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    readRepository.findOne.mockResolvedValue(tag);
    getOneCase = new TagGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the tag', async () => {
      const view = await getOneCase.execute({ tagId: '300' });

      expect(readRepository.findOne).toHaveBeenCalledWith('300');
      expect(view).toBe(tag);
    });

    it('refuses an unknown tag with TAG_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ tagId: '999' })).rejects.toMatchObject({
        code: 'TAG_NOT_FOUND',
        message: 'Tag 999 was not found',
      });
    });
  });
});
