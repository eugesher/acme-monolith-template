import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { TagAggregate } from '../../../domain';
import { TagDeleteCase } from '../tag-delete.case';
import type { ITagRepositoryPort } from '../../../outbound';

describe('TagDeleteCase', () => {
  let calls: string[];
  let tag: TagAggregate;
  let repository: jest.Mocked<ITagRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let deleteCase: TagDeleteCase;

  beforeEach(() => {
    calls = [];
    tag = TagAggregate.reconstitute({
      id: '300',
      name: 'fragile',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    repository = {
      lockOne: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(tag);
    });
    repository.delete.mockImplementation(() => {
      calls.push('delete');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    deleteCase = new TagDeleteCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('locks the tag, then deletes it in the same transaction', async () => {
      await deleteCase.execute({ tagId: '300' });

      expect(calls).toEqual(['begin', 'lockOne', 'delete', 'commit']);
      expect(repository.lockOne).toHaveBeenCalledWith('300');
      expect(repository.delete).toHaveBeenCalledWith(tag);
    });

    it('logs the deletion after the commit', async () => {
      await deleteCase.execute({ tagId: '300' });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '300' }, 'Tag deleted');
    });

    it('refuses an unknown tag with TAG_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(deleteCase.execute({ tagId: '999' })).rejects.toMatchObject({
        code: 'TAG_NOT_FOUND',
        message: 'Tag 999 was not found',
      });
      expect(repository.delete).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
