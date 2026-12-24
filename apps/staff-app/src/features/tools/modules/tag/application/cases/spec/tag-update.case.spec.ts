import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { TagAggregate, type ITagReconstitute } from '../../../domain';
import { TagUpdateCase } from '../tag-update.case';
import type { ITagRepositoryPort } from '../../../outbound';

describe('TagUpdateCase', () => {
  let calls: string[];
  let record: ITagReconstitute;
  let repository: jest.Mocked<ITagRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let updateCase: TagUpdateCase;

  beforeEach(() => {
    calls = [];
    record = {
      id: '300',
      name: 'fragile',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    repository = {
      lockOne: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(TagAggregate.reconstitute(record));
    });
    repository.update.mockImplementation((tag) => {
      calls.push('update');

      return Promise.resolve(
        TagAggregate.reconstitute({
          ...record,
          name: tag.toSnapshot().name,
          updatedAt: new Date('2026-01-03T00:00:00.000Z'),
        }),
      );
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    updateCase = new TagUpdateCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('locks the tag, then renames it in the same transaction and answers it as stored', async () => {
      const view = await updateCase.execute({ tagId: '300', name: ' heavy ' });

      expect(repository.lockOne).toHaveBeenCalledWith('300');
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'commit']);
      expect(view).toEqual({
        id: '300',
        name: 'heavy',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
    });

    it('logs the change after the commit', async () => {
      await updateCase.execute({ tagId: '300', name: 'heavy' });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '300', name: 'heavy' }, 'Tag updated');
    });

    it('logs a no-op and writes nothing when the name stays', async () => {
      const view = await updateCase.execute({ tagId: '300', name: undefined });

      expect(view).toMatchObject({ name: 'fragile', updatedAt: '2026-01-01T00:00:00.000Z' });
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { id: '300', name: 'fragile' },
        'Tag update was a no-op',
      );
    });

    it('refuses a taken name with TAG_NAME_TAKEN and announces nothing', async () => {
      repository.update.mockResolvedValue(null);

      await expect(updateCase.execute({ tagId: '300', name: ' heavy ' })).rejects.toMatchObject({
        code: 'TAG_NAME_TAKEN',
        message: 'A tag named heavy already exists',
      });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses an unknown tag with TAG_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(updateCase.execute({ tagId: '999', name: 'heavy' })).rejects.toMatchObject({
        code: 'TAG_NOT_FOUND',
        message: 'Tag 999 was not found',
      });
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
