import { HttpStatus } from '@nestjs/common';

export class PermissionE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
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
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_FORBIDDEN = {
    response: {
      status: HttpStatus.FORBIDDEN,
      body: {
        code: 'FORBIDDEN',
        details: null,
        message: 'Insufficient permissions',
        statusCode: HttpStatus.FORBIDDEN,
      },
    },
    state: { changed: [] },
  };
}
