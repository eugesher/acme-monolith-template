import argon2 from 'argon2';
import { isEmail } from 'class-validator';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import Joi from 'joi';
import { join } from 'path';
import { DataSource, type QueryRunner } from 'typeorm';

interface IAdminEnv {
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
  DATABASE_NAME: string;
  DATABASE_SSL_CA: string;
  AUTH_ARGON2_MEMORY_COST: number;
  AUTH_ARGON2_TIME_COST: number;
  AUTH_ARGON2_PARALLELISM: number;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
}

interface IInsertResult {
  insertId: number;
}

const ROOT: string = join(import.meta.dirname, '../..');
const ROLE_NAME = 'admin';
const PERMISSION_CODE = 'access:manage';
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 256;

const validEmail: Joi.CustomValidator<string> = (email, helpers) =>
  isEmail(email) ? email : helpers.error('string.email');

const validPassword: Joi.CustomValidator<string> = (password, helpers) => {
  const { length } = Array.from(password);

  if (length < PASSWORD_MIN_LENGTH) {
    return helpers.error('string.min', { limit: PASSWORD_MIN_LENGTH });
  }

  return length > PASSWORD_MAX_LENGTH
    ? helpers.error('string.max', { limit: PASSWORD_MAX_LENGTH })
    : password;
};

const readEnv = (): IAdminEnv => {
  dotenv.config({
    path: join(ROOT, 'env/migrations/.env'),
    quiet: true,
  });

  const schema = Joi.object<IAdminEnv>({
    DATABASE_HOST: Joi.string().hostname().required(),
    DATABASE_PORT: Joi.number().port().min(1).required(),
    DATABASE_USER: Joi.string().required(),
    DATABASE_PASSWORD: Joi.string().required(),
    DATABASE_NAME: Joi.string().required(),
    DATABASE_SSL_CA: Joi.string().allow('').required(),
    AUTH_ARGON2_MEMORY_COST: Joi.number()
      .integer()
      .min(
        Joi.ref('AUTH_ARGON2_PARALLELISM', {
          adjust: (parallelism: number) => parallelism * 8,
        }),
      )
      .required(),
    AUTH_ARGON2_TIME_COST: Joi.number().integer().positive().required(),
    AUTH_ARGON2_PARALLELISM: Joi.number().integer().positive().required(),
    ADMIN_EMAIL: Joi.string().trim().lowercase().required().custom(validEmail),
    ADMIN_PASSWORD: Joi.string().required().custom(validPassword),
  }).unknown();
  const result = schema.validate(process.env);

  if (result.error) {
    throw new Error(`Config validation error: ${result.error.message}`);
  }

  return result.value;
};

const createAdmin = async (
  runner: QueryRunner,
  email: string,
  passwordHash: string,
): Promise<void> => {
  const user = (await runner.query('INSERT INTO staff_user (email, password_hash) VALUES (?, ?)', [
    email,
    passwordHash,
  ])) as IInsertResult;
  const role = (await runner.query(
    'INSERT INTO staff_role (name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
    [ROLE_NAME],
  )) as IInsertResult;

  await runner.query('INSERT IGNORE INTO staff_role_permissions (role_id, code) VALUES (?, ?)', [
    role.insertId,
    PERMISSION_CODE,
  ]);
  await runner.query('INSERT INTO staff_user_roles (user_id, role_id) VALUES (?, ?)', [
    user.insertId,
    role.insertId,
  ]);
};

const run = async (env: IAdminEnv): Promise<void> => {
  const passwordHash = await argon2.hash(env.ADMIN_PASSWORD, {
    type: argon2.argon2id,
    memoryCost: env.AUTH_ARGON2_MEMORY_COST,
    timeCost: env.AUTH_ARGON2_TIME_COST,
    parallelism: env.AUTH_ARGON2_PARALLELISM,
  });
  const ssl =
    env.DATABASE_SSL_CA === ''
      ? undefined
      : { ca: readFileSync(env.DATABASE_SSL_CA, 'utf8'), verifyIdentity: true };
  const dataSource = new DataSource({
    type: 'mysql',
    host: env.DATABASE_HOST,
    port: env.DATABASE_PORT,
    username: env.DATABASE_USER,
    password: env.DATABASE_PASSWORD,
    database: env.DATABASE_NAME,
    ssl,
    timezone: 'Z',
    extra: { allowPublicKeyRetrieval: ssl === undefined },
  });

  await dataSource.initialize();

  const runner = dataSource.createQueryRunner();

  try {
    await runner.startTransaction();
    await createAdmin(runner, env.ADMIN_EMAIL, passwordHash);
    await runner.commitTransaction();
  } catch (error) {
    await runner.rollbackTransaction();

    throw error;
  } finally {
    await runner.release();
    await dataSource.destroy();
  }
};

try {
  const env = readEnv();

  await run(env);

  process.stdout.write(`Created admin ${env.ADMIN_EMAIL}\n`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);

  process.stderr.write(`Admin creation failed: ${message}\n`);
  process.exitCode = 1;
}
