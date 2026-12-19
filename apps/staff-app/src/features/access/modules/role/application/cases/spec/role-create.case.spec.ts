import { PermissionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import {
  RoleCreateInsertOutcomeEnum,
  type IRoleCreateRepositoryPort,
  type IRoleTransactionPort,
} from '../../../outbound';
import { RoleCreateCase } from '../role-create.case';

describe('RoleCreateCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IRoleCreateRepositoryPort>;
  let transaction: jest.Mocked<IRoleTransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: RoleCreateCase;

  beforeEach(() => {
    calls = [];
    repository = { insert: jest.fn(), insertRolePermissions: jest.fn(), findInserted: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve({ outcome: RoleCreateInsertOutcomeEnum.INSERTED, id: '7' });
    });
    repository.insertRolePermissions.mockImplementation(() => {
      calls.push('insertRolePermissions');

      return Promise.resolve();
    });
    repository.findInserted.mockImplementation(() => {
      calls.push('findInserted');

      return Promise.resolve({
        id: '7',
        name: 'auditor',
        description: 'Reads the ledger',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        rolePermissions: [
          { code: PermissionCodeEnum.LEDGER_READ },
          { code: PermissionCodeEnum.ORDER_READ },
        ],
      });
    });
    transaction = { run: jest.fn() };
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
    it('stores the role with its unique permission codes in one transaction', async () => {
      const view = await createCase.execute({
        name: ' auditor ',
        description: 'Reads the ledger',
        permissionCodes: [
          PermissionCodeEnum.LEDGER_READ,
          PermissionCodeEnum.ORDER_READ,
          PermissionCodeEnum.LEDGER_READ,
        ],
      });

      expect(view).toEqual({
        id: '7',
        name: 'auditor',
        description: 'Reads the ledger',
        permissionCodes: ['ledger:read', 'order:read'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      expect(repository.insert).toHaveBeenCalledWith({
        name: 'auditor',
        description: 'Reads the ledger',
      });
      expect(repository.insertRolePermissions).toHaveBeenCalledWith([
        { roleId: '7', code: 'ledger:read' },
        { roleId: '7', code: 'order:read' },
      ]);
      expect(repository.findInserted).toHaveBeenCalledWith('7');
      expect(calls).toEqual(['begin', 'insert', 'insertRolePermissions', 'findInserted', 'commit']);
      expect(logger.info).toHaveBeenCalledWith({ id: '7' }, 'Role created');
    });

    it('stores a role without permissions', async () => {
      repository.findInserted.mockResolvedValue({
        id: '7',
        name: 'auditor',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        rolePermissions: [],
      });

      const view = await createCase.execute({
        name: 'auditor',
        description: undefined,
        permissionCodes: [],
      });

      expect(view).toEqual({
        id: '7',
        name: 'auditor',
        description: null,
        permissionCodes: [],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      expect(repository.insertRolePermissions).toHaveBeenCalledWith([]);
    });

    it('rejects a blank name before opening the transaction', async () => {
      const create = createCase.execute({
        name: '   ',
        description: undefined,
        permissionCodes: [],
      });

      await expect(create).rejects.toMatchObject({ code: 'ROLE_NAME_INVALID' });
      expect(transaction.run).not.toHaveBeenCalled();
    });

    it('refuses a taken name and rolls the transaction back', async () => {
      repository.insert.mockResolvedValue({ outcome: RoleCreateInsertOutcomeEnum.DUPLICATE });

      const create = createCase.execute({
        name: 'admin',
        description: undefined,
        permissionCodes: [],
      });

      await expect(create).rejects.toMatchObject({
        code: 'ROLE_NAME_TAKEN',
        message: 'Role name admin is already taken',
      });
      expect(calls).not.toContain('commit');
      expect(repository.insertRolePermissions).not.toHaveBeenCalled();
    });

    it('rethrows any other error of the repository', async () => {
      const failure = new Error('connection lost');
      repository.insert.mockRejectedValue(failure);

      const create = createCase.execute({
        name: 'auditor',
        description: undefined,
        permissionCodes: [],
      });

      await expect(create).rejects.toBe(failure);
    });

    it('rolls the transaction back when the permissions fail to store', async () => {
      repository.insertRolePermissions.mockRejectedValue(new Error('deadlock'));

      const create = createCase.execute({
        name: 'auditor',
        description: undefined,
        permissionCodes: [PermissionCodeEnum.LEDGER_READ],
      });

      await expect(create).rejects.toThrow('deadlock');
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
