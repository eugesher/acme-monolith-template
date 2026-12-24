import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { RoleAggregate, RoleOwnAccessLostException, type IRoleReconstitute } from '../../../domain';
import { RoleReassignPermissionsCase } from '../role-reassign-permissions.case';
import type { IRoleIdentityPort, IRoleRepositoryPort } from '../../../outbound';
import type { IRoleReassignPermissionsCommand } from '../../types';

describe('RoleReassignPermissionsCase', () => {
  let calls: string[];
  let command: IRoleReassignPermissionsCommand;
  let record: IRoleReconstitute;
  let repository: jest.Mocked<IRoleRepositoryPort>;
  let identity: jest.Mocked<IRoleIdentityPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let reassignPermissionsCase: RoleReassignPermissionsCase;

  beforeEach(() => {
    calls = [];
    command = {
      roleId: '2',
      permissionCodes: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.LEDGER_READ],
      actorId: '1',
    };
    record = {
      id: '2',
      name: 'editor',
      description: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
    };
    repository = { lockOne: jest.fn(), insert: jest.fn(), update: jest.fn() };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(RoleAggregate.reconstitute(record));
    });
    repository.update.mockImplementation((role) => {
      calls.push('update');

      const { permissionCodes } = role.toSnapshot();

      return Promise.resolve(RoleAggregate.reconstitute({ ...record, permissionCodes }));
    });
    identity = { assertManages: jest.fn() };
    identity.assertManages.mockImplementation(() => {
      calls.push('assertManages');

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
    reassignPermissionsCase = new RoleReassignPermissionsCase(
      repository,
      identity,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('writes the codes under the lock of the role, then checks the access of the actor', async () => {
      const view = await reassignPermissionsCase.execute(command);

      expect(view).toEqual({ data: ['ledger:read', 'product:read'] });
      expect(repository.lockOne).toHaveBeenCalledWith('2');
      expect(identity.assertManages).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'assertManages', 'commit']);
    });

    it('logs the new codes after the commit', async () => {
      await reassignPermissionsCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith(
        { id: '2', rolePermissions: [{ code: 'ledger:read' }, { code: 'product:read' }] },
        'Role permissions reassigned',
      );
    });

    it('writes nothing and logs a no-op for the codes the role already has', async () => {
      const view = await reassignPermissionsCase.execute({
        ...command,
        permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
      });

      expect(view).toEqual({ data: ['product:read'] });
      expect(repository.update).not.toHaveBeenCalled();
      expect(identity.assertManages).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { id: '2', rolePermissions: [{ code: 'product:read' }] },
        'Role permissions reassign was a no-op',
      );
    });

    it('refuses a role that does not exist with ROLE_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(reassignPermissionsCase.execute(command)).rejects.toMatchObject({
        code: 'ROLE_NOT_FOUND',
      });
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('announces nothing when the actor would lose their own access', async () => {
      identity.assertManages.mockRejectedValue(new RoleOwnAccessLostException());

      await expect(reassignPermissionsCase.execute(command)).rejects.toMatchObject({
        code: 'ROLE_OWN_ACCESS_LOST',
      });
      expect(calls).not.toContain('commit');
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
