import { HttpException, type ArgumentsHost } from '@nestjs/common';

import { HttpExceptionFilter } from '@acme-libs/http';
import { makePinoLoggerMock } from '@acme-libs/testing';

import {
  UserEmailInvalidException,
  UserEmailTakenException,
  UserNotFoundException,
  UserOwnAccessLostException,
  UserPasswordTooWeakException,
  UserRoleNotFoundException,
  UserSelfDisableException,
} from '../../../domain';
import { UserHttpExceptionFilter } from '../user-http-exception.filter';

describe('UserHttpExceptionFilter', () => {
  let baseCatch: jest.SpyInstance<void, [HttpException, ArgumentsHost]>;
  let filter: UserHttpExceptionFilter;

  beforeEach(() => {
    baseCatch = jest
      .spyOn(HttpExceptionFilter.prototype, 'catch')
      .mockImplementation(() => undefined) as unknown as jest.SpyInstance<
      void,
      [HttpException, ArgumentsHost]
    >;
    filter = new UserHttpExceptionFilter(
      {} as ConstructorParameters<typeof UserHttpExceptionFilter>[0],
      makePinoLoggerMock(),
    );
  });

  it('hands the HttpException over together with the same host', () => {
    const host = {} as ArgumentsHost;

    filter.catch(new UserRoleNotFoundException(['1']), host);

    expect(baseCatch).toHaveBeenCalledTimes(1);
    expect(baseCatch).toHaveBeenCalledWith(expect.any(HttpException), host);
  });

  it.each([
    ['USER_EMAIL_INVALID', 400, new UserEmailInvalidException('domain message')],
    ['USER_PASSWORD_TOO_WEAK', 400, new UserPasswordTooWeakException(12, 'domain message')],
    ['USER_NOT_FOUND', 404, new UserNotFoundException('1', 'domain message')],
    ['USER_EMAIL_TAKEN', 409, new UserEmailTakenException('domain message')],
    ['USER_OWN_ACCESS_LOST', 409, new UserOwnAccessLostException('domain message')],
    ['USER_SELF_DISABLE', 409, new UserSelfDisableException('domain message')],
    ['USER_ROLE_NOT_FOUND', 422, new UserRoleNotFoundException(['99'], 'domain message')],
  ])(
    'maps %s to %i with the code and the domain message in the body',
    (code, status, exception) => {
      filter.catch(exception, {} as ArgumentsHost);

      const [error] = baseCatch.mock.calls[0];

      expect(error.getStatus()).toBe(status);
      expect(error.getResponse()).toMatchObject({
        statusCode: status,
        message: 'domain message',
        code,
      });
    },
  );

  it('adds the missing roles to the body', () => {
    filter.catch(new UserRoleNotFoundException(['98', '99']), {} as ArgumentsHost);

    const [error] = baseCatch.mock.calls[0];

    expect(error.getResponse()).toEqual({
      statusCode: 422,
      message: 'Some of the roles do not exist',
      code: 'USER_ROLE_NOT_FOUND',
      details: { missingRoleIds: ['98', '99'] },
    });
  });
});
