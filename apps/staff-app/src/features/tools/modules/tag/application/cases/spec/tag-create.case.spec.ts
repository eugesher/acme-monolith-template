import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { TagAggregate } from '../../../domain';
import { TagCreateCase } from '../tag-create.case';
import type { ITagRepositoryPort } from '../../../outbound';

describe('TagCreateCase', () => {
  let calls: string[];
  let repository: jest.Mocked<ITagRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: TagCreateCase;

  beforeEach(() => {
    calls = [];
    repository = {
      lockOne: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        TagAggregate.reconstitute({
          id: '300',
          name: 'fragile',
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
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
    createCase = new TagCreateCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('stores the tag in one transaction and answers it as stored', async () => {
      const view = await createCase.execute({ name: ' fragile ' });

      expect(repository.insert).toHaveBeenCalledWith({ name: 'fragile' });
      expect(calls).toEqual(['begin', 'insert', 'commit']);
      expect(view).toEqual({
        id: '300',
        name: 'fragile',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
    });

    it('logs the creation after the commit', async () => {
      await createCase.execute({ name: 'fragile' });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '300', name: 'fragile' }, 'Tag created');
    });

    it('refuses a taken name with TAG_NAME_TAKEN and announces nothing', async () => {
      repository.insert.mockResolvedValue(null);

      await expect(createCase.execute({ name: ' fragile ' })).rejects.toMatchObject({
        code: 'TAG_NAME_TAKEN',
        message: 'A tag named fragile already exists',
      });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses a blank name before it writes', async () => {
      await expect(createCase.execute({ name: ' ' })).rejects.toMatchObject({
        code: 'TAG_NAME_INVALID',
      });
      expect(transaction.run).not.toHaveBeenCalled();
    });
  });
});
