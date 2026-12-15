import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { NoteCreateCase } from '../note-create.case';
import type { INoteCreateCandidate } from '../../../domain';
import type { INoteCreateRepositoryPort, INoteTransactionPort } from '../../../outbound';

describe('NoteCreateCase', () => {
  let repository: jest.Mocked<INoteCreateRepositoryPort>;
  let transaction: jest.Mocked<INoteTransactionPort>;
  let calls: string[];
  let logger: PinoLoggerMock;
  let createCase: NoteCreateCase;

  beforeEach(() => {
    repository = { insert: jest.fn(), findInserted: jest.fn() };
    repository.insert.mockResolvedValue('7');
    repository.findInserted.mockResolvedValue({
      id: '7',
      subjectType: 'product',
      subjectId: '42',
      title: 'Customer call',
      body: 'Check the supplier',
      authorId: 'admin-1',
      resolved: false,
      version: 1,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    logger = makePinoLoggerMock();
    calls = [];
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    createCase = new NoteCreateCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('stores an unresolved note and answers the stored note', async () => {
      const view = await createCase.execute({
        subjectType: 'product',
        subjectId: ' 42 ',
        title: 'Customer call',
        body: ' Check the supplier ',
        authorId: 'admin-1',
      });
      const [note] = repository.insert.mock.calls[0] as [INoteCreateCandidate];

      expect(note.subjectId).toBe('42');
      expect(note.body).toBe('Check the supplier');
      expect(note.resolved).toBe(false);
      expect(note.version).toBe(1);
      expect(view).toEqual({
        id: '7',
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Check the supplier',
        authorId: 'admin-1',
        resolved: false,
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(logger.info).toHaveBeenCalledWith(
        { id: '7', subjectType: 'product', subjectId: '42', authorId: 'admin-1' },
        'Note created',
      );
    });

    it('inserts and reads the note back inside one transaction', async () => {
      repository.insert.mockImplementation(() => {
        calls.push('insert');

        return Promise.resolve('7');
      });
      repository.findInserted.mockImplementation(() => {
        calls.push('findInserted');

        return Promise.resolve({
          id: '7',
          subjectType: 'product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Check the supplier',
          authorId: 'admin-1',
          resolved: false,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        });
      });

      await createCase.execute({
        subjectType: 'product',
        subjectId: '42',
        title: 'Customer call',
        body: 'Check the supplier',
        authorId: 'admin-1',
      });

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['begin', 'insert', 'findInserted', 'commit']);
    });

    it('refuses an invalid note before storing anything', async () => {
      await expect(
        createCase.execute({
          subjectType: 'Product',
          subjectId: '42',
          title: 'Customer call',
          body: 'Check the supplier',
          authorId: 'admin-1',
        }),
      ).rejects.toMatchObject({ code: 'NOTE_SUBJECT_INVALID' });
      expect(repository.insert).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
