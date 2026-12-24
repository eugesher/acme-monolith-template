import { TagCommonSubjectTypeEnum } from '@acme-staff/contracts/tag';

import { TagCommonFindSubjectIdsCase } from '../tag-common-find-subject-ids.case';
import type { ITagCommonReadRepositoryPort } from '../../../outbound';

describe('TagCommonFindSubjectIdsCase', () => {
  let readRepository: jest.Mocked<ITagCommonReadRepositoryPort>;
  let findSubjectIdsCase: TagCommonFindSubjectIdsCase;

  beforeEach(() => {
    readRepository = { listTags: jest.fn(), listSubjectIds: jest.fn(), lockTags: jest.fn() };
    readRepository.listSubjectIds.mockResolvedValue(['100', '101']);
    findSubjectIdsCase = new TagCommonFindSubjectIdsCase(readRepository);
  });

  describe('execute', () => {
    it('answers the ids of the subjects that carry the tag', async () => {
      const subjectIds = await findSubjectIdsCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        tagId: '300',
      });

      expect(readRepository.listSubjectIds).toHaveBeenCalledWith({
        subjectType: 'product',
        tagId: '300',
      });
      expect(subjectIds).toEqual(['100', '101']);
    });
  });
});
