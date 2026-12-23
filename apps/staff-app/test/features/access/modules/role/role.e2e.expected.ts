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
            description: null,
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
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '2',
            name: 'editor',
            description: null,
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
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '3',
            name: 'viewer',
            description: null,
            permissionCodes: [
              'ledger:read',
              'order:read',
              'product:read',
              'queue:read',
              'tag:read',
            ],
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        name: 'auditor',
        description: 'Reads the ledger',
        permissionCodes: ['ledger:read', 'order:read'],
        createdAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_role', 'table staff_role_permissions'],
      database: {
        staff_role: [{ name: 'auditor', description: 'Reads the ledger' }],
        staff_role_permissions: [{ code: 'ledger:read' }, { code: 'order:read' }],
      },
    },
  };
  public static readonly CREATE_EMPTY_PERMISSIONS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        name: 'auditor',
        description: null,
        permissionCodes: [],
        createdAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_role'],
      database: {
        staff_role: [{ name: 'auditor', description: null }],
        staff_role_permissions: [],
      },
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
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_SUCCESS = {
    arranged: { ledgerResponse: { status: HttpStatus.OK } },
    response: {
      status: HttpStatus.OK,
      body: { data: ['product:write'] },
    },
    state: {
      changed: ['table staff_role_permissions'],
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
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_CONCURRENT = {
    responses: Array.from({ length: 6 }, () => ({ status: HttpStatus.OK })),
    state: {
      changed: ['table staff_role_permissions'],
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
      changed: ['table staff_role_permissions'],
      database: { staff_role_permissions: [{ role_id: expect.stringMatching(/^[12]$/) }] },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_EMPTY = {
    response: {
      status: HttpStatus.OK,
      body: { data: [] },
    },
    state: { changed: ['table staff_role_permissions'], database: { staff_role_permissions: [] } },
  };
  public static readonly CREATE_BLANK_NAME = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'name', messages: ['name must be longer than or equal to 1 characters'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_BLANK_DESCRIPTION = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'description',
              messages: ['description must be longer than or equal to 1 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '3',
        name: 'viewer',
        description: null,
        permissionCodes: ['ledger:read', 'order:read', 'product:read', 'queue:read', 'tag:read'],
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_UNKNOWN_ROLE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ROLE_NOT_FOUND',
        details: null,
        message: 'Role 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleId',
              messages: ['roleId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_PERMISSIONS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: { data: ['ledger:read', 'order:read', 'product:read', 'queue:read', 'tag:read'] },
    },
    state: { changed: [] },
  };
  public static readonly GET_PERMISSIONS_UNKNOWN_ROLE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ROLE_NOT_FOUND',
        details: null,
        message: 'Role 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_PERMISSIONS_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleId',
              messages: ['roleId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_NAME_OF_WIDE_CHARACTERS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'ROLE_NAME_INVALID',
        details: null,
        message: 'Role.name must be a non-empty string of at most 64 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { staff_role: [] } },
  };
  public static readonly CREATE_UNKNOWN_PERMISSION = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'permissionCodes', messages: [expect.stringContaining('permissionCodes')] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { staff_role: [] } },
  };
  public static readonly CREATE_OTHER_TYPES = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: [
                'name must be shorter than or equal to 64 characters',
                'name must be longer than or equal to 1 characters',
                'name must be a string',
              ],
            },
            {
              field: 'description',
              messages: [
                'description must be shorter than or equal to 255 characters',
                'description must be longer than or equal to 1 characters',
                'description must be a string',
              ],
            },
            {
              field: 'permissionCodes',
              messages: [
                'permissionCodes must contain no more than 13 elements',
                'permissionCodes must be an array',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'name', messages: ['name must be shorter than or equal to 64 characters'] },
            {
              field: 'description',
              messages: ['description must be shorter than or equal to 255 characters'],
            },
            {
              field: 'permissionCodes',
              messages: ['permissionCodes must contain no more than 13 elements'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_UNCHANGED = {
    response: {
      status: HttpStatus.OK,
      body: { data: ['ledger:read', 'order:read', 'product:read', 'queue:read', 'tag:read'] },
    },
    state: {
      changed: [],
      database: {
        staff_role_permissions: [
          { code: 'ledger:read' },
          { code: 'order:read' },
          { code: 'product:read' },
          { code: 'queue:read' },
          { code: 'tag:read' },
        ],
      },
      writes: 0,
    },
  };
  public static readonly REASSIGN_PERMISSIONS_ADDED = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          'ledger:read',
          'order:read',
          'order:write',
          'product:read',
          'queue:read',
          'tag:read',
        ],
      },
    },
    state: {
      changed: ['table staff_role_permissions'],
      database: {
        staff_role_permissions: [
          { code: 'ledger:read' },
          { code: 'order:read' },
          { code: 'order:write' },
          { code: 'product:read' },
          { code: 'queue:read' },
          { code: 'tag:read' },
        ],
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_DISABLED_MEANWHILE = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'ROLE_OWN_ACCESS_LOST',
        details: null,
        message: 'This change would leave you without access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table staff_user'],
      database: {
        staff_role_permissions: [
          { code: 'ledger:read' },
          { code: 'order:read' },
          { code: 'product:read' },
          { code: 'queue:read' },
          { code: 'tag:read' },
        ],
      },
    },
  };
  public static readonly REASSIGN_PERMISSIONS_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'roleId', messages: ['roleId must be a positive integer'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_NOT_A_LIST = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'permissionCodes',
              messages: [
                'permissionCodes must contain no more than 13 elements',
                'permissionCodes must be an array',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_TOO_MANY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'permissionCodes',
              messages: ['permissionCodes must contain no more than 13 elements'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_PERMISSIONS_UNKNOWN = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'permissionCodes',
              messages: [
                'each value in permissionCodes must be one of the following values: ledger:read, access:manage, product:read, product:write, product:archive, product:restock, order:read, order:write, queue:read, queue:retry, queue:delete, tag:read, tag:write',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
}
