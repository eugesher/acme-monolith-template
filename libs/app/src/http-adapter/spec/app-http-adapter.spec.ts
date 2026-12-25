import { Controller, Get, Module, Req } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { NestNodeApplication, NodeRequest } from '@nestjs/platform-node';

import { EnvHelper } from '@acme-libs/config';
import { AppNameEnum } from '@acme-libs/kernel';

import { AppHttpAdapter } from '../app-http-adapter';

describe('AppHttpAdapter', () => {
  const directory = mkdtempSync(join(tmpdir(), 'app-http-adapter-'));
  const envFile = join(directory, '.env');

  @Controller()
  class IpController {
    @Get('ip')
    public ip(@Req() request: NodeRequest): { ip: string | undefined } {
      return { ip: request.ip };
    }
  }

  @Module({ controllers: [IpController] })
  class IpModule {}

  const ipOf = async (remoteAddress: string): Promise<unknown> => {
    const httpAdapter = AppHttpAdapter.create(AppNameEnum.STAFF_APP);
    const app = await NestFactory.create<NestNodeApplication>(IpModule, httpAdapter, {
      logger: false,
    });

    await app.init();

    const response = await app.inject({
      method: 'GET',
      url: '/ip',
      remoteAddress,
      headers: { 'x-forwarded-for': '203.0.113.7' },
    });

    await app.close();

    return response.json<{ ip: string }>().ip;
  };

  beforeEach(() => {
    jest.spyOn(EnvHelper, 'appEnvFilePaths').mockReturnValue([envFile]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    rmSync(envFile, { force: true });
    delete process.env.HTTP_TRUSTED_PROXIES;
  });

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it.each([
    ['', '127.0.0.1', '127.0.0.1'],
    ['loopback', '127.0.0.1', '203.0.113.7'],
    ['10.0.0.0/8', '10.1.2.3', '203.0.113.7'],
    ['10.0.0.0/8', '192.0.2.1', '192.0.2.1'],
  ])(
    'with the trusted proxies "%s" sees a request from %s as coming from %s',
    async (proxies, remoteAddress, ip) => {
      writeFileSync(envFile, `HTTP_TRUSTED_PROXIES=${proxies}\n`);

      expect(await ipOf(remoteAddress)).toBe(ip);
    },
  );

  it('takes the value of process.env over the env file', async () => {
    writeFileSync(envFile, 'HTTP_TRUSTED_PROXIES=\n');
    process.env.HTTP_TRUSTED_PROXIES = 'loopback';

    expect(await ipOf('127.0.0.1')).toBe('203.0.113.7');
  });

  it('takes an empty value of process.env over the env file', async () => {
    writeFileSync(envFile, 'HTTP_TRUSTED_PROXIES=loopback\n');
    process.env.HTTP_TRUSTED_PROXIES = '';

    expect(await ipOf('127.0.0.1')).toBe('127.0.0.1');
  });

  it.each([
    ['an invalid list', 'HTTP_TRUSTED_PROXIES=1\n'],
    [
      'a list with an invalid address after a valid one',
      'HTTP_TRUSTED_PROXIES=loopback,nonsense\n',
    ],
    ['an env file without the variable', 'PORT=3000\n'],
    ['no env file', undefined],
  ])('trusts no proxy with %s', async (_case, content) => {
    if (content !== undefined) {
      writeFileSync(envFile, content);
    }

    expect(await ipOf('127.0.0.1')).toBe('127.0.0.1');
  });
});
