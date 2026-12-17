import { IdentityExceptionCodeEnum, PermissionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { RoleReassignPermissionsCase } from '../role-reassign-permissions.case';
import type {
  IRoleAccessPort,
  IRoleReassignPermissionsRepositoryPort,
  IRoleTransactionPort,
} from '../../../outbound';

describe('RoleReassignPermissionsCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IRoleReassignPermissionsRepositoryPort>;
  let access: jest.Mocked<IRoleAccessPort>;
  let transaction: jest.Mocked<IRoleTransactionPort>;
  let logger: PinoLoggerMock;
  let reassignPermissionsCase: RoleReassignPermissionsCase;

  beforeEach(() => {
    calls = [];
    repository = {
      lockRole: jest.fn(),
      deleteRolePermissions: jest.fn(),
      insertRolePermissions: jest.fn(),
    };
    repository.lockRole.mockImplementation(() => {
      calls.push('lockRole');

      return Promise.resolve({
        id: '2',
        name: 'editor',
        rolePermissions: [{ code: PermissionCodeEnum.ACCESS_MANAGE }],
      });
    });
    repository.deleteRolePermissions.mockImplementation(() => {
      calls.push('deleteRolePermissions');

      return Promise.resolve();
    });
    repository.insertRolePermissions.mockImplementation(() => {
      calls.push('insertRolePermissions');

      return Promise.resolve();
    });
    access = { isManager: jest.fn() };
    access.isManager.mockImplementation(() => {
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
      access,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('locks the role and reassigns its permissions in one transaction', async () => {
      const view = await reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [PermissionCodeEnum.ACCESS_MANAGE, PermissionCodeEnum.PRODUCT_READ],
        actorId: 'admin-1',
      });

      expect(view).toEqual({
        id: '2',
        name: 'editor',
        permissionCodes: ['access:manage', 'product:read'],
      });
      expect(repository.lockRole).toHaveBeenCalledWith('2');
      expect(repository.deleteRolePermissions).toHaveBeenCalledWith('2');
      expect(repository.insertRolePermissions).toHaveBeenCalledWith([
        { roleId: '2', code: 'access:manage' },
        { roleId: '2', code: 'product:read' },
      ]);
      expect(calls).toEqual([
        'begin',
        'lockRole',
        'deleteRolePermissions',
        'insertRolePermissions',
        'isManager',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        {
          name: 'editor',
          rolePermissions: [{ code: 'access:manage' }, { code: 'product:read' }],
        },
        'Role permissions reassigned',
      );
    });

    it('rolls the change back when it takes access:manage from its own author', async () => {
      access.isManager.mockResolvedValue(false);

      const reassign = reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST,
        message: 'This change would leave you without access:manage',
      });
      expect(access.isManager).toHaveBeenCalledWith('admin-1');
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown role', async () => {
      repository.lockRole.mockResolvedValue(null);

      const reassign = reassignPermissionsCase.execute({
        roleId: '1',
        permissionCodes: [],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_ROLE_NOT_FOUND,
        message: 'Role 1 was not found',
      });
      expect(repository.deleteRolePermissions).not.toHaveBeenCalled();
    });

    it('rolls the transaction back without inserting when the old permissions fail to delete', async () => {
      repository.deleteRolePermissions.mockRejectedValue(new Error('deadlock'));

      const reassign = reassignPermissionsCase.execute({
        roleId: '2',
        permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toThrow('deadlock');
      expect(repository.insertRolePermissions).not.toHaveBeenCalled();
      expect(calls).not.toContain('commit');
    });
  });
});
