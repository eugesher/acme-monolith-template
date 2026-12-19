import { TagGetOneModel } from '../../../domain';
import { TagGetOneCase } from '../tag-get-one.case';
import type { TagAccessService } from '../../services/tag-access.service';

describe('TagGetOneCase', () => {
  let accessService: jest.Mocked<Pick<TagAccessService, 'load'>>;
  let getOneCase: TagGetOneCase;

  beforeEach(() => {
    accessService = { load: jest.fn() };
    accessService.load.mockResolvedValue(
      TagGetOneModel.reconstitute({
        id: '300',
        name: 'fragile',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      }),
    );
    getOneCase = new TagGetOneCase(accessService as unknown as TagAccessService);
  });

  describe('execute', () => {
    it('answers the view of the tag', async () => {
      const view = await getOneCase.execute({ tagId: '300' });

      expect(accessService.load).toHaveBeenCalledWith(
        { tagId: '300' },
        TagGetOneModel.reconstitute,
      );
      expect(view).toEqual({
        id: '300',
        name: 'fragile',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
    });
  });
});
