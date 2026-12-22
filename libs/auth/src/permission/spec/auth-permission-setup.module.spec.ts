import { Controller, Get, Global, Module, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { AUTH_USER_VALIDATOR_PORT, type IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { AuthJwtSetupModule } from '../../jwt/auth-jwt-setup.module';
import { AuthPermissionSetupModule } from '../auth-permission-setup.module';
import { RequiresPermission } from '../requires-permission.decorator';

describe('AuthPermissionSetupModule', () => {
  let app: INestApplication;
  let url: string;

  beforeEach(async () => {
    @Controller()
    class ProbeController {
      @Get('plain')
      public plain(): string {
        return 'plain';
      }

      @RequiresPermission(PermissionCodeEnum.PRODUCT_READ)
      @Get('note')
      public note(): string {
        return 'note';
      }
    }

    @Global()
    @Module({
      exports: [AUTH_USER_VALIDATOR_PORT],
      providers: [
        {
          provide: AUTH_USER_VALIDATOR_PORT,
          useValue: {
            validateSubject: (command: { token: string }) => {
              const users: Record<string, IAuthCurrentUserView> = {
                'ann-token': {
                  id: 'ann',
                  email: 'ann@example.com',
                  permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
                },
                'bob-token': {
                  id: 'bob',
                  email: 'bob@example.com',
                  permissionCodes: [PermissionCodeEnum.LEDGER_READ],
                },
              };

              return Promise.resolve(users[command.token] ?? null);
            },
          },
        },
      ],
    })
    class ValidatorModule {}

    @Module({
      imports: [ValidatorModule, AuthJwtSetupModule, AuthPermissionSetupModule],
      controllers: [ProbeController],
    })
    class TestModule {}

    app = await NestFactory.create(TestModule, new NodeAdapter(), { logger: false });
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers 401 without a token on a gated route, the JWT guard runs before the permissions guard', async () => {
    const response = await fetch(`${url}/note`);

    expect(response.status).toBe(401);
  });

  it('admits a user holding a required permission', async () => {
    const response = await fetch(`${url}/note`, {
      headers: { authorization: 'Bearer ann-token' },
    });

    expect(response.status).toBe(200);
  });

  it('answers 403 to a user without the permission', async () => {
    const response = await fetch(`${url}/note`, {
      headers: { authorization: 'Bearer bob-token' },
    });

    expect(response.status).toBe(403);
  });

  it('lets a route without claim decorators through for any authenticated user', async () => {
    const response = await fetch(`${url}/plain`, {
      headers: { authorization: 'Bearer bob-token' },
    });

    expect(response.status).toBe(200);
  });
});
