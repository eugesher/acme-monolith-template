import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { NoteAggregate } from '../../../domain';
import { NoteCreateCase } from '../note-create.case';
import type { INoteRepositoryPort } from '../../../outbound';
import type { INoteCreateCommand } from '../../types';

describe('NoteCreateCase', () => {
  let calls: string[];
  let command: INoteCreateCommand;
  let repository: jest.Mocked<INoteRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: NoteCreateCase;

  beforeEach(() => {
    calls = [];
    command = {
      subjectType: 'order',
      subjectId: '600',
      title: undefined,
      body: ' Call before delivery ',
      authorId: '7',
    };
    repository = {
      findOwned: jest.fn(),
      lockOwned: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    repository.insert.mockImplementation((candidate) => {
      calls.push('insert');

      return Promise.resolve(
        NoteAggregate.reconstitute({
          ...candidate,
          id: '1',
          version: 1,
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
    createCase = new NoteCreateCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('stores the note in one transaction and answers it as stored', async () => {
      const view = await createCase.execute(command);

      expect(repository.insert).toHaveBeenCalledWith({
        subjectType: 'order',
        subjectId: '600',
        title: 'Call before delivery',
        body: 'Call before delivery',
        authorId: '7',
        resolved: false,
      });
      expect(calls).toEqual(['begin', 'insert', 'commit']);
      expect(view).toEqual({
        id: '1',
        subjectType: 'order',
        subjectId: '600',
        title: 'Call before delivery',
        body: 'Call before delivery',
        authorId: '7',
        resolved: false,
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
    });

    it('logs the creation after the commit', async () => {
      await createCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith(
        { id: '1', subjectType: 'order', subjectId: '600', authorId: '7' },
        'Note created',
      );
    });

    it('refuses a blank body before it writes', async () => {
      await expect(createCase.execute({ ...command, body: ' ' })).rejects.toMatchObject({
        code: 'NOTE_BODY_INVALID',
      });
      expect(transaction.run).not.toHaveBeenCalled();
    });
  });
});
