import { PermissionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { RoleReassignPermissionsCase } from '../role-reassign-permissions.case';
import type {
  IRoleIdentityPort,
  IRoleReassignPermissionsRepositoryPort,
  IRoleTransactionPort,
} from '../../../outbound';

describe('RoleReassignPermissionsCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IRoleReassignPermissionsRepositoryPort>;
  let identity: jest.Mocked<IRoleIdentityPort>;
  let transaction: jest.Mocked<IRoleTransactionPort>;
  let logger: PinoLoggerMock;
  let reassignPermissionsCase: RoleReassignPermissionsCase;

  beforeEach(() => {
    calls = [];
    repository = {
      lockOne: jest.fn(),
      insertRolePermissions: jest.fn(),
      deleteRolePermissions: jest.fn(),
    };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve({
        id: '2',
        name: 'editor',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        rolePermissions: [
          { code: PermissionCodeEnum.LEDGER_READ },
          { code: PermissionCodeEnum.ACCESS_MANAGE },
        ],
      });
    });
    repository.insertRolePermissions.mockImplementation(() => {
      calls.push('insertRolePermissions');

      return Promise.resolve();
    });
    repository.deleteRolePermissions.mockImplementation(() => {
      calls.push('deleteRolePermissions');

      return Promise.resolve();
    });
    identity = { isManager: jest.fn() };
    identity.isManager.mockImplementation(() => {
      calls.push('isManager');

      return Promise.resolve(true);
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    reassignPermissionsCase = new RoleReassignPermissionsCase(
      repository,
      identity,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('locks the role and changes only the permissions that differ in one transaction', async () => {
      const view = await reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.ACCESS_MANAGE],
        actorId: '1',
      });

      expect(view).toEqual({ data: ['access:manage', 'product:read'] });
      expect(repository.lockOne).toHaveBeenCalledWith('2');
      expect(repository.deleteRolePermissions).toHaveBeenCalledWith({
        roleId: '2',
        codes: ['ledger:read'],
      });
      expect(repository.insertRolePermissions).toHaveBeenCalledWith({
        roleId: '2',
        codes: ['product:read'],
      });
      expect(identity.isManager).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual([
        'begin',
        'lockOne',
        'deleteRolePermissions',
        'insertRolePermissions',
        'isManager',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '2', rolePermissions: [{ code: 'access:manage' }, { code: 'product:read' }] },
        'Role permissions reassigned',
      );
    });

    it('writes nothing for the codes the role already has', async () => {
      const view = await reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [
          PermissionCodeEnum.ACCESS_MANAGE,
          PermissionCodeEnum.LEDGER_READ,
          PermissionCodeEnum.ACCESS_MANAGE,
        ],
        actorId: '1',
      });

      expect(view).toEqual({ data: ['access:manage', 'ledger:read'] });
      expect(calls).toEqual(['begin', 'lockOne', 'commit']);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '2', rolePermissions: [{ code: 'access:manage' }, { code: 'ledger:read' }] },
        'Role permissions reassign was a no-op',
      );
    });

    it('rolls the change back when it takes access:manage from its own author', async () => {
      identity.isManager.mockResolvedValue(false);

      const reassign = reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
        actorId: '1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: 'ROLE_OWN_ACCESS_LOST',
        message: 'This change would leave you without access:manage',
      });
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown role and changes nothing', async () => {
      repository.lockOne.mockResolvedValue(null);

      const reassign = reassignPermissionsCase.execute({
        roleId: '99',
        permissionCodes: [],
        actorId: '1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: 'ROLE_NOT_FOUND',
        message: 'Role 99 was not found',
      });
      expect(calls).toEqual(['begin']);
    });
  });
});
