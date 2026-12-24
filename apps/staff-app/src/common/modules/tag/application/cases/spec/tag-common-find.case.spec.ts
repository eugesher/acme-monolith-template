import { TagCommonSubjectTypeEnum } from '@acme-staff/contracts/tag';

import { TagCommonFindCase } from '../tag-common-find.case';
import type { ITagCommonReadRepositoryPort } from '../../../outbound';

describe('TagCommonFindCase', () => {
  let readRepository: jest.Mocked<ITagCommonReadRepositoryPort>;
  let findCase: TagCommonFindCase;

  beforeEach(() => {
    readRepository = { listTags: jest.fn(), listSubjectIds: jest.fn(), lockTags: jest.fn() };
    readRepository.listTags.mockResolvedValue([{ id: '300', name: 'fragile' }]);
    findCase = new TagCommonFindCase(readRepository);
  });

  describe('execute', () => {
    it('answers the tags of the subject', async () => {
      const tags = await findCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
      });

      expect(readRepository.listTags).toHaveBeenCalledWith({
        subjectType: 'product',
        subjectId: '100',
      });
      expect(tags).toEqual([{ id: '300', name: 'fragile' }]);
    });
  });
});
