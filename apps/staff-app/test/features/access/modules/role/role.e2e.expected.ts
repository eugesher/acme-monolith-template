import { HttpStatus } from '@nestjs/common';

export class RoleE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          {
            id: '1',
            name: 'admin',
            permissionCodes: [
              'access:manage',
              'ledger:read',
              'order:read',
              'order:write',
              'product:archive',
              'product:read',
              'product:restock',
              'product:write',
              'queue:delete',
              'queue:read',
              'queue:retry',
              'tag:read',
              'tag:write',
            ],
          },
          {
            id: '2',
            name: 'editor',
            permissionCodes: [
              'ledger:read',
              'order:read',
              'order:write',
              'product:archive',
              'product:read',
              'product:restock',
              'product:write',
              'tag:read',
              'tag:write',
            ],
          },
          {
            id: '3',
            name: 'viewer',
            permissionCodes: [
              'ledger:read',
              'order:read',
              'product:read',
              'queue:read',
              'tag:read',
            ],
          },
        ],
      },
    },
  };
  public static readonly CREATE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        name: 'auditor',
        permissionCodes: ['ledger:read', 'order:read'],
      },
    },
    state: {
      database: {
        staff_role: [{ name: 'auditor' }],
        staff_role_permissions: [{ code: 'ledger:read' }, { code: 'order:read' }],
      },
    },
  };
  public static readonly CREATE_EMPTY_PERMISSIONS = {
    response: {
      status: HttpStatus.CREATED,
      body: { id: expect.stringMatching(/^\d+$/), name: 'auditor', permissionCodes: [] },
    },
    state: {
      database: { staff_role: [{ name: 'auditor' }], staff_role_permissions: [] },
    },
  };
  public static readonly CREATE_NAME_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'ROLE_NAME_TAKEN',
        details: null,
        message: 'Role name admin is already taken',
        statusCode: HttpStatus.CONFLICT,
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_SUCCESS = {
    arranged: { ledgerResponse: { status: HttpStatus.OK } },
    response: {
      status: HttpStatus.OK,
      body: { id: '3', name: 'viewer', permissionCodes: ['product:write'] },
    },
    state: {
      responses: {
        ledger: {
          status: HttpStatus.FORBIDDEN,
          body: {
            code: 'FORBIDDEN',
            details: null,
            message: 'Insufficient permissions',
            statusCode: HttpStatus.FORBIDDEN,
          },
        },
      },
      database: { staff_role_permissions: [{ role_id: '3', code: 'product:write' }] },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_UNKNOWN_ROLE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ROLE_NOT_FOUND',
        details: null,
        message: 'Role 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_OWN_ACCESS_LOST = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'ROLE_OWN_ACCESS_LOST',
        details: null,
        message: 'This change would leave you without access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_CONCURRENT = {
    responses: Array.from({ length: 6 }, () => ({ status: HttpStatus.OK })),
    state: {
      database: {
        staff_role_permissions: [
          { role_id: '3', code: expect.stringMatching(/^(product|tag):write$/) },
        ],
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_LAST_ADMINS_CONCURRENT = {
    responses: { ok: 1 },
    state: {
      database: { staff_role_permissions: [{ role_id: expect.stringMatching(/^[12]$/) }] },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_EMPTY = {
    response: {
      status: HttpStatus.OK,
      body: { id: '3', name: 'viewer', permissionCodes: [] },
    },
    state: { database: { staff_role_permissions: [] } },
  };
}
