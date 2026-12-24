import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { TagCommonSubjectTypeEnum } from '@acme-staff/contracts/tag';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { TagSubjectAggregate } from '../../../domain';
import { TagCommonReplaceCase } from '../tag-common-replace.case';
import type { ITagCommonReadRepositoryPort, ITagCommonRepositoryPort } from '../../../outbound';

describe('TagCommonReplaceCase', () => {
  let calls: string[];
  let repository: jest.Mocked<ITagCommonRepositoryPort>;
  let readRepository: jest.Mocked<ITagCommonReadRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let replaceCase: TagCommonReplaceCase;

  beforeEach(() => {
    calls = [];
    repository = { findOne: jest.fn(), update: jest.fn() };
    repository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve(
        TagSubjectAggregate.reconstitute({
          subjectType: 'product',
          subjectId: '100',
          tagIds: ['300', '301'],
        }),
      );
    });
    repository.update.mockImplementation((tagSubject) => {
      calls.push('update');

      return Promise.resolve(tagSubject);
    });
    readRepository = { listTags: jest.fn(), listSubjectIds: jest.fn(), lockTags: jest.fn() };
    readRepository.lockTags.mockImplementation(() => {
      calls.push('lockTags');

      return Promise.resolve([
        { id: '301', name: 'fragile' },
        { id: '302', name: 'heavy' },
      ]);
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    replaceCase = new TagCommonReplaceCase(repository, readRepository, transaction, logger);
  });

  describe('execute', () => {
    it('locks the tags, then replaces those of the subject in the same transaction', async () => {
      const tags = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
        tagIds: ['302', '301'],
      });

      expect(calls).toEqual(['begin', 'lockTags', 'findOne', 'update', 'commit']);
      expect(readRepository.lockTags).toHaveBeenCalledWith(['302', '301']);
      expect(repository.findOne).toHaveBeenCalledWith({ subjectType: 'product', subjectId: '100' });
      expect(repository.update.mock.calls[0][0].pendingChanges).toEqual({
        addedTagIds: ['302'],
        removedTagIds: ['300'],
      });
      expect(tags).toEqual([
        { id: '301', name: 'fragile' },
        { id: '302', name: 'heavy' },
      ]);
    });

    it('logs the change after the commit', async () => {
      await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
        tagIds: ['302', '301'],
      });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith(
        {
          subjectType: 'product',
          subjectId: '100',
          subjectTags: [{ tagId: '301' }, { tagId: '302' }],
        },
        'Subject tags replaced',
      );
    });

    it('logs a no-op and writes nothing when the subject already carries the tags', async () => {
      readRepository.lockTags.mockResolvedValue([
        { id: '300', name: 'cold' },
        { id: '301', name: 'fragile' },
      ]);

      const tags = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
        tagIds: ['301', '300'],
      });

      expect(tags).toEqual([
        { id: '300', name: 'cold' },
        { id: '301', name: 'fragile' },
      ]);
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        {
          subjectType: 'product',
          subjectId: '100',
          subjectTags: [{ tagId: '300' }, { tagId: '301' }],
        },
        'Subject tags replace was a no-op',
      );
    });

    it('refuses tags that do not exist with their ids and writes nothing', async () => {
      await expect(
        replaceCase.execute({
          subjectType: TagCommonSubjectTypeEnum.PRODUCT,
          subjectId: '100',
          tagIds: ['302', '999'],
        }),
      ).rejects.toMatchObject({
        code: 'TAG_SUBJECT_TAG_NOT_FOUND',
        missingTagIds: ['999'],
      });
      expect(repository.update).not.toHaveBeenCalled();
      expect(calls).not.toContain('commit');
    });
  });
});
