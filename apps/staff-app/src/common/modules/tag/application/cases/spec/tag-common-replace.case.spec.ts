import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { TagCommonSubjectTypeEnum } from '@acme-staff/contracts/tag';

import { TagCommonReplaceCase } from '../tag-common-replace.case';
import type { ITagCommonReplaceRepositoryPort, ITagCommonTransactionPort } from '../../../outbound';

describe('TagCommonReplaceCase', () => {
  let calls: string[];
  let repository: jest.Mocked<ITagCommonReplaceRepositoryPort>;
  let transaction: jest.Mocked<ITagCommonTransactionPort>;
  let logger: PinoLoggerMock;
  let replaceCase: TagCommonReplaceCase;

  beforeEach(() => {
    calls = [];
    repository = {
      lockMany: jest.fn(),
      findTagSubjects: jest.fn(),
      insertTagSubjects: jest.fn(),
      deleteTagSubjects: jest.fn(),
    };
    repository.lockMany.mockImplementation(() => {
      calls.push('lockMany');

      return Promise.resolve([
        { id: '301', name: 'promo' },
        { id: '302', name: 'vip' },
      ]);
    });
    repository.findTagSubjects.mockImplementation(() => {
      calls.push('findTagSubjects');

      return Promise.resolve([{ tagId: '300' }, { tagId: '301' }]);
    });
    repository.insertTagSubjects.mockImplementation(() => {
      calls.push('insertTagSubjects');

      return Promise.resolve();
    });
    repository.deleteTagSubjects.mockImplementation(() => {
      calls.push('deleteTagSubjects');

      return Promise.resolve();
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    replaceCase = new TagCommonReplaceCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('links the new tags and unlinks the dropped ones in one transaction', async () => {
      const view = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
        tagIds: ['302', '301'],
      });

      expect(view).toEqual({
        outcome: 'replaced',
        tags: [
          { id: '301', name: 'promo' },
          { id: '302', name: 'vip' },
        ],
        missingTagIds: [],
      });
      expect(repository.lockMany).toHaveBeenCalledWith(['302', '301']);
      expect(repository.findTagSubjects).toHaveBeenCalledWith({
        subjectType: 'product',
        subjectId: '100',
      });
      expect(repository.deleteTagSubjects).toHaveBeenCalledWith({
        subjectType: 'product',
        subjectId: '100',
        tagIds: ['300'],
      });
      expect(repository.insertTagSubjects).toHaveBeenCalledWith({
        subjectType: 'product',
        subjectId: '100',
        tagIds: ['302'],
      });
      expect(calls).toEqual([
        'begin',
        'lockMany',
        'findTagSubjects',
        'deleteTagSubjects',
        'insertTagSubjects',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        {
          subjectType: 'product',
          subjectId: '100',
          subjectTags: [{ tagId: '301' }, { tagId: '302' }],
        },
        'Subject tags replaced',
      );
    });

    it('answers tag-not-found and writes nothing when a tag does not exist', async () => {
      const view = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.ORDER,
        subjectId: '600',
        tagIds: ['301', '998', '999'],
      });

      expect(view).toEqual({
        outcome: 'tag-not-found',
        tags: [],
        missingTagIds: ['998', '999'],
      });
      expect(calls).toEqual(['begin', 'lockMany', 'commit']);
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('answers unchanged, writes nothing and logs a no-op when the subject has exactly these tags', async () => {
      repository.findTagSubjects.mockResolvedValue([{ tagId: '301' }, { tagId: '302' }]);

      const view = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: '100',
        tagIds: ['302', '301'],
      });

      expect(view).toEqual({
        outcome: 'unchanged',
        tags: [
          { id: '301', name: 'promo' },
          { id: '302', name: 'vip' },
        ],
        missingTagIds: [],
      });
      expect(repository.deleteTagSubjects).not.toHaveBeenCalled();
      expect(repository.insertTagSubjects).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        {
          subjectType: 'product',
          subjectId: '100',
          subjectTags: [{ tagId: '301' }, { tagId: '302' }],
        },
        'Subject tags replace was a no-op',
      );
    });

    it('clears the tags of the subject for an empty list', async () => {
      repository.lockMany.mockResolvedValue([]);

      const view = await replaceCase.execute({
        subjectType: TagCommonSubjectTypeEnum.ORDER,
        subjectId: '600',
        tagIds: [],
      });

      expect(view).toEqual({ outcome: 'replaced', tags: [], missingTagIds: [] });
      expect(repository.deleteTagSubjects).toHaveBeenCalledWith({
        subjectType: 'order',
        subjectId: '600',
        tagIds: ['300', '301'],
      });
      expect(repository.insertTagSubjects).toHaveBeenCalledWith({
        subjectType: 'order',
        subjectId: '600',
        tagIds: [],
      });
    });

    it('does not commit when a write fails', async () => {
      repository.insertTagSubjects.mockRejectedValue(new Error('connection lost'));

      await expect(
        replaceCase.execute({
          subjectType: TagCommonSubjectTypeEnum.PRODUCT,
          subjectId: '100',
          tagIds: ['301', '302'],
        }),
      ).rejects.toThrow('connection lost');
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('neither links nor commits when the unlink fails', async () => {
      repository.deleteTagSubjects.mockRejectedValue(new Error('connection lost'));

      await expect(
        replaceCase.execute({
          subjectType: TagCommonSubjectTypeEnum.PRODUCT,
          subjectId: '100',
          tagIds: ['301', '302'],
        }),
      ).rejects.toThrow('connection lost');
      expect(repository.insertTagSubjects).not.toHaveBeenCalled();
      expect(calls).not.toContain('commit');
    });
  });
});
