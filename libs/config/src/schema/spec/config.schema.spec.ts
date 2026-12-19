import { readFileSync } from 'fs';
import Joi from 'joi';
import { join } from 'path';

import { ConfigSchema } from '../config.schema';

describe('ConfigSchema', () => {
  describe('APP', () => {
    it('accepts the API reference outside production', () => {
      const { error } = Joi.object(ConfigSchema.APP).validate({
        NODE_ENV: 'development',
        PORT: 3000,
        API_PREFIX: 'api',
        API_USE_API_REFERENCE: true,
      });

      expect(error).toBeUndefined();
    });

    it('refuses the API reference in production', () => {
      const { error } = Joi.object(ConfigSchema.APP).validate({
        NODE_ENV: 'production',
        PORT: 3000,
        API_PREFIX: 'api',
        API_USE_API_REFERENCE: true,
      });

      expect(error?.message).toBe('"API_USE_API_REFERENCE" must be [false]');
    });
  });

  describe('QUEUE', () => {
    it.each(['acme:queue', 'acme-e2e:queue'])('accepts the prefix %s', (prefix) => {
      const { error } = Joi.object(ConfigSchema.QUEUE).validate({
        QUEUE_PREFIX: prefix,
        ENQUEUE_RETRY_ATTEMPTS: 3,
      });

      expect(error).toBeUndefined();
    });

    it.each(['', 'acme:', 'acme queue', 'Acme:Queue'])('refuses the prefix "%s"', (prefix) => {
      const { error } = Joi.object(ConfigSchema.QUEUE).validate({
        QUEUE_PREFIX: prefix,
        ENQUEUE_RETRY_ATTEMPTS: 3,
      });

      expect(error?.message).toMatch(/^"QUEUE_PREFIX" /);
    });
  });

  describe('HTTP', () => {
    const schema = Joi.object({ HTTP_TRUSTED_PROXIES: ConfigSchema.HTTP.HTTP_TRUSTED_PROXIES });

    it.each([
      '',
      'loopback',
      'linklocal,uniquelocal',
      '10.0.0.0/8',
      '127.0.0.1, ::1',
      '172.18.0.0/16,fd00::/8',
    ])('accepts the trusted proxies "%s"', (proxies) => {
      const { error } = schema.validate({ HTTP_TRUSTED_PROXIES: proxies });

      expect(error).toBeUndefined();
    });

    it.each([
      ['true', 'true'],
      ['1', '1'],
      ['loopback,', ''],
      ['10.0.0.0/33', '10.0.0.0/33'],
      ['loopback,proxy.local', 'proxy.local'],
    ])('refuses the trusted proxies "%s"', (proxies, invalid) => {
      const { error } = schema.validate({ HTTP_TRUSTED_PROXIES: proxies });

      expect(error?.message).toBe(
        `"HTTP_TRUSTED_PROXIES" has "${invalid}": list IP addresses, subnets, loopback, linklocal or uniquelocal, comma-separated`,
      );
    });

    it('refuses a missing list', () => {
      const { error } = schema.validate({});

      expect(error?.message).toBe('"HTTP_TRUSTED_PROXIES" is required');
    });
  });

  describe('OBSERVABILITY', () => {
    const schema = Joi.object({
      NODE_ENV: ConfigSchema.APP.NODE_ENV,
      LOG_LEVEL: ConfigSchema.OBSERVABILITY.LOG_LEVEL,
    });

    it.each(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'])(
      'accepts the log level %s outside production',
      (level) => {
        const { error } = schema.validate({ NODE_ENV: 'test', LOG_LEVEL: level });

        expect(error).toBeUndefined();
      },
    );

    it.each(['trace', 'debug', 'info'])('accepts the log level %s in production', (level) => {
      const { error } = schema.validate({ NODE_ENV: 'production', LOG_LEVEL: level });

      expect(error).toBeUndefined();
    });

    it.each(['warn', 'error', 'fatal', 'silent'])(
      'refuses the log level %s in production',
      (level) => {
        const { error } = schema.validate({ NODE_ENV: 'production', LOG_LEVEL: level });

        expect(error?.message).toBe('"LOG_LEVEL" must be one of [trace, debug, info]');
      },
    );
  });

  describe('CREDENTIALS', () => {
    describe.each(['staff-app', 'customer-app'])('JWT_SECRET of the %s example', (appName) => {
      let schema: Joi.ObjectSchema;
      let secret: string | undefined;

      beforeEach(() => {
        const examplePath = join(process.cwd(), 'env/apps', appName, '.env.example');
        const example = readFileSync(examplePath, 'utf8');

        schema = Joi.object({
          NODE_ENV: ConfigSchema.APP.NODE_ENV,
          JWT_SECRET: ConfigSchema.CREDENTIALS.JWT_SECRET,
        });
        secret = /^JWT_SECRET=(.+)$/m.exec(example)?.[1];
      });

      it('is refused in production without being repeated in the error', () => {
        const { error } = schema.validate({ NODE_ENV: 'production', JWT_SECRET: secret });

        expect(error?.message).toBe(
          '"JWT_SECRET" is the published secret of .env.example: set your own',
        );
      });

      it.each(['development', 'test'])('is accepted in %s', (nodeEnv) => {
        const { error } = schema.validate({ NODE_ENV: nodeEnv, JWT_SECRET: secret });

        expect(error).toBeUndefined();
      });
    });

    it.each([
      ['accepts a secret of your own', 'access-secret-of-at-least-thirty-two-chars', undefined],
      [
        'refuses a short secret',
        'short',
        '"JWT_SECRET" length must be at least 32 characters long',
      ],
    ])('%s in production', (_title, secret, message) => {
      const schema = Joi.object({
        NODE_ENV: ConfigSchema.APP.NODE_ENV,
        JWT_SECRET: ConfigSchema.CREDENTIALS.JWT_SECRET,
      });

      const { error } = schema.validate({ NODE_ENV: 'production', JWT_SECRET: secret });

      expect(error?.message).toBe(message);
    });

    it('refuses an argon2 memory cost below eight KiB per lane', () => {
      const { error } = Joi.object(ConfigSchema.CREDENTIALS).validate({
        JWT_SECRET: 'access-secret-of-at-least-thirty-two-chars',
        JWT_EXPIRES_IN: '15m',
        AUTH_ARGON2_MEMORY_COST: 31,
        AUTH_ARGON2_TIME_COST: 2,
        AUTH_ARGON2_PARALLELISM: 4,
        AUTH_ARGON2_MAX_CONCURRENCY: 4,
        AUTH_ARGON2_QUEUE_TIMEOUT_MS: 5000,
      });

      expect(error?.message).toBe(
        '"AUTH_ARGON2_MEMORY_COST" must be at least 32: 8 KiB per lane of AUTH_ARGON2_PARALLELISM',
      );
    });
  });

  it('lists every variable once across the fragments', () => {
    const keys = [
      ConfigSchema.APP,
      ConfigSchema.DATABASE,
      ConfigSchema.REDIS,
      ConfigSchema.QUEUE,
      ConfigSchema.CREDENTIALS,
      ConfigSchema.HTTP,
      ConfigSchema.OBSERVABILITY,
    ].flatMap((fragment) => Object.keys(fragment));

    expect(new Set(keys).size).toBe(keys.length);
  });
});
