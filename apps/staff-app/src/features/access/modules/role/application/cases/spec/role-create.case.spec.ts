import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { RoleAggregate } from '../../../domain';
import { RoleCreateCase } from '../role-create.case';
import type { IRoleRepositoryPort } from '../../../outbound';
import type { IRoleCreateCommand } from '../../types';

describe('RoleCreateCase', () => {
  let calls: string[];
  let command: IRoleCreateCommand;
  let repository: jest.Mocked<IRoleRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: RoleCreateCase;

  beforeEach(() => {
    calls = [];
    command = {
      name: ' auditor ',
      description: undefined,
      permissionCodes: [PermissionCodeEnum.LEDGER_READ],
    };
    repository = { lockOne: jest.fn(), insert: jest.fn(), update: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        RoleAggregate.reconstitute({
          id: '7',
          name: 'auditor',
          description: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          permissionCodes: [PermissionCodeEnum.LEDGER_READ],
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
    createCase = new RoleCreateCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('stores the role in one transaction and answers it as stored', async () => {
      const view = await createCase.execute(command);

      expect(repository.insert).toHaveBeenCalledWith({
        name: 'auditor',
        description: null,
        permissionCodes: ['ledger:read'],
      });
      expect(calls).toEqual(['begin', 'insert', 'commit']);
      expect(view).toEqual({
        id: '7',
        name: 'auditor',
        description: null,
        permissionCodes: ['ledger:read'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });

    it('logs the creation after the commit', async () => {
      await createCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '7' }, 'Role created');
    });

    it('refuses a taken name with ROLE_NAME_TAKEN and announces nothing', async () => {
      repository.insert.mockResolvedValue(null);

      await expect(createCase.execute(command)).rejects.toMatchObject({ code: 'ROLE_NAME_TAKEN' });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses a blank name before it writes', async () => {
      await expect(createCase.execute({ ...command, name: ' ' })).rejects.toMatchObject({
        code: 'ROLE_NAME_INVALID',
      });
      expect(repository.insert).not.toHaveBeenCalled();
    });
  });
});
