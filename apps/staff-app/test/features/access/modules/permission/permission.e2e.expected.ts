import { HttpStatus } from '@nestjs/common';

export class PermissionE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        codes: [
          'ledger:read',
          'access:manage',
          'product:read',
          'product:write',
          'product:archive',
          'product:restock',
          'order:read',
          'order:write',
          'queue:read',
          'queue:retry',
          'queue:delete',
          'tag:read',
          'tag:write',
        ],
      },
    },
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
  };
}
