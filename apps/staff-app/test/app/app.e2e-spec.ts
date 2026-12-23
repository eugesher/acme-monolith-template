import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

import { SnakeNamingStrategy } from '@acme-libs/database';
import { HealthE2E } from '@acme-libs/testing';
import * as coreEntities from '@acme-core/entities';
import * as staffEntities from '@acme-staff/common/entities';

import {
  AccessE2E,
  AuthE2E,
  CatalogE2E,
  LedgerE2E,
  QueueE2E,
  SalesE2E,
  ToolsE2E,
  WarehouseE2E,
} from '../features';
import { AdminCreateE2E } from '../scripts';
import { AppE2EContext } from './app.e2e-context';

describe('App', () => {
  jest.setTimeout(90000);

  const ctx = new AppE2EContext();

  const healthE2E = HealthE2E.of(ctx);
  const accessE2E = AccessE2E.of(ctx);
  const authE2E = AuthE2E.of(ctx);
  const ledgerE2E = LedgerE2E.of(ctx);
  const queueE2E = QueueE2E.of(ctx);
  const toolsE2E = ToolsE2E.of(ctx);
  const salesE2E = SalesE2E.of(ctx);
  const warehouseE2E = WarehouseE2E.of(ctx);
  const catalogE2E = CatalogE2E.of(ctx);
  const adminCreateE2E = AdminCreateE2E.of(ctx);

  beforeAll(async () => {
    await ctx.init();
  });

  afterEach(() => {
    expect(ctx.extractRootLoggerWarnCalls()).toEqual([]);
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('should describe no answer whose body is an array at the top level', () => {
    expect(ctx.arrayResponses()).toEqual([]);
  });

  it('should run in America/New_York, the time zone of the e2e config', () => {
    expect(ctx.timeZone()).toEqual({ name: 'America/New_York', offsetsInMinutes: [300, 240] });
  });

  it('should migrate the database to the schema of every entity', async () => {
    const config = ctx.moduleFixture.get(ConfigService);
    const dataSource = new DataSource({
      type: 'mysql',
      host: config.getOrThrow<string>('DATABASE_HOST'),
      port: config.getOrThrow<number>('DATABASE_PORT'),
      username: config.getOrThrow<string>('DATABASE_USER'),
      password: config.getOrThrow<string>('DATABASE_PASSWORD'),
      database: config.getOrThrow<string>('DATABASE_NAME'),
      entities: [...Object.values(coreEntities), ...Object.values(staffEntities)],
      namingStrategy: new SnakeNamingStrategy(),
    });

    await dataSource.initialize();

    try {
      const sql = await dataSource.driver.createSchemaBuilder().log();

      expect(sql.upQueries).toEqual([]);
    } finally {
      await dataSource.destroy();
    }
  });

  it('should tell accents apart in an email and compare an idempotency key byte by byte', async () => {
    const collationData = await ctx.dataSource.query(
      `SELECT table_name AS tableName, column_name AS columnName, collation_name AS collationName
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND (table_name, column_name) IN (
           ('customer', 'email'), ('staff_user', 'email'), ('idempotency_key', 'idempotency_key')
         )
       ORDER BY table_name`,
    );

    expect(collationData).toEqual([
      { tableName: 'customer', columnName: 'email', collationName: 'utf8mb4_0900_as_ci' },
      {
        tableName: 'idempotency_key',
        columnName: 'idempotency_key',
        collationName: 'utf8mb4_bin',
      },
      { tableName: 'staff_user', columnName: 'email', collationName: 'utf8mb4_0900_as_ci' },
    ]);
  });

  it('should refuse to delete a staff user who wrote a note or a revision', async () => {
    const runner = ctx.dataSource.createQueryRunner();

    await runner.startTransaction();

    try {
      await runner.query(
        'INSERT INTO staff_user (id, email, password_hash) VALUES (901, ?, ?), (902, ?, ?)',
        ['note-author@example.com', 'no-hash', 'revision-editor@example.com', 'no-hash'],
      );
      await runner.query('UPDATE note SET author_id = 901 WHERE id = 200');
      await runner.query('UPDATE note_revision SET editor_id = 902 WHERE id = 200');

      await expect(runner.query('DELETE FROM staff_user WHERE id = 901')).rejects.toMatchObject({
        code: 'ER_ROW_IS_REFERENCED_2',
      });
      await expect(runner.query('DELETE FROM staff_user WHERE id = 902')).rejects.toMatchObject({
        code: 'ER_ROW_IS_REFERENCED_2',
      });
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  });

  it('should mount these routes, each behind its access', () => {
    expect(ctx.routeAccess()).toEqual([
      ['GET /api/access/permissions', 'access:manage'],
      ['GET /api/access/roles', 'access:manage'],
      ['POST /api/access/roles', 'access:manage'],
      ['GET /api/access/roles/:roleId', 'access:manage'],
      ['GET /api/access/roles/:roleId/permissions', 'access:manage'],
      ['PUT /api/access/roles/:roleId/permissions', 'access:manage'],
      ['GET /api/access/users', 'access:manage'],
      ['POST /api/access/users', 'access:manage'],
      ['GET /api/access/users/:userId', 'access:manage'],
      ['POST /api/access/users/:userId/disable', 'access:manage'],
      ['POST /api/access/users/:userId/enable', 'access:manage'],
      ['GET /api/access/users/:userId/roles', 'access:manage'],
      ['PUT /api/access/users/:userId/roles', 'access:manage'],
      ['POST /api/auth/login', 'public'],
      ['GET /api/auth/me', 'authenticated'],
      ['GET /api/catalog/products', 'product:read'],
      ['POST /api/catalog/products', 'product:write'],
      ['GET /api/catalog/products/:productId', 'product:read'],
      ['PATCH /api/catalog/products/:productId', 'product:write'],
      ['POST /api/catalog/products/:productId/archive', 'product:archive'],
      ['POST /api/catalog/products/:productId/publish', 'product:write'],
      ['GET /api/catalog/products/:productId/tags', 'product:read'],
      ['PUT /api/catalog/products/:productId/tags', 'product:write'],
      ['GET /api/health', 'public'],
      ['GET /api/health/ready', 'public'],
      ['GET /api/ledger/entries', 'ledger:read'],
      ['GET /api/queues', 'queue:read'],
      ['GET /api/queues/:queueName/jobs/failed', 'queue:read'],
      ['DELETE /api/queues/:queueName/jobs/failed/:jobId', 'queue:delete'],
      ['POST /api/queues/:queueName/jobs/failed/:jobId/retry', 'queue:retry'],
      ['GET /api/sales/orders', 'order:read'],
      ['GET /api/sales/orders/:orderId', 'order:read'],
      ['GET /api/sales/orders/:orderId/tags', 'order:read'],
      ['PUT /api/sales/orders/:orderId/tags', 'order:write'],
      ['GET /api/tools/notes', 'authenticated'],
      ['POST /api/tools/notes', 'authenticated'],
      ['DELETE /api/tools/notes/:noteId', 'authenticated'],
      ['GET /api/tools/notes/:noteId', 'authenticated'],
      ['PATCH /api/tools/notes/:noteId', 'authenticated'],
      ['POST /api/tools/notes/:noteId/resolve', 'authenticated'],
      ['GET /api/tools/notes/:noteId/revisions', 'authenticated'],
      ['GET /api/tools/tags', 'tag:read'],
      ['POST /api/tools/tags', 'tag:write'],
      ['DELETE /api/tools/tags/:tagId', 'tag:write'],
      ['GET /api/tools/tags/:tagId', 'tag:read'],
      ['PATCH /api/tools/tags/:tagId', 'tag:write'],
      ['GET /api/warehouse/product-stocks/:productId', 'product:restock'],
      ['POST /api/warehouse/product-stocks/:productId/add', 'product:restock'],
    ]);
  });

  it('should refuse every route that is not public without a token with 401', async () => {
    const answers = await ctx.answersOf('', (access) => access !== 'public');

    expect(answers.length).toEqual(45);
    expect(answers.filter(({ status }) => status !== 401)).toEqual([]);
  });

  it('should refuse every route behind a permission to a staff user without roles with 403', async () => {
    await ctx.dataSource.query(
      "INSERT INTO staff_user (id, email, password_hash) VALUES (912, 'no-roles@example.com', 'no-hash')",
    );

    try {
      const accessToken = ctx.jwtService.sign({ sub: '912' });
      const answers = await ctx.answersOf(accessToken, (access) => access.includes(':'));

      expect(answers.length).toEqual(37);
      expect(answers.filter(({ status }) => status !== 403)).toEqual([]);
    } finally {
      await ctx.dataSource.query('DELETE FROM staff_user WHERE id = 912');
    }
  });

  it('should validate each route with these DTOs of its path, query and body', () => {
    expect(ctx.routeDtos()).toEqual([
      ['GET /api/access/permissions'],
      ['GET /api/access/roles'],
      ['POST /api/access/roles', 'RoleCreateRequestDto'],
      ['GET /api/access/roles/:roleId', 'RoleIdParamDto'],
      ['GET /api/access/roles/:roleId/permissions', 'RoleIdParamDto'],
      [
        'PUT /api/access/roles/:roleId/permissions',
        'RoleIdParamDto',
        'RoleReassignPermissionsRequestDto',
      ],
      ['GET /api/access/users', 'UserGetManyQueryDto'],
      ['POST /api/access/users', 'UserRegisterRequestDto'],
      ['GET /api/access/users/:userId', 'UserIdParamDto'],
      ['POST /api/access/users/:userId/disable', 'UserIdParamDto'],
      ['POST /api/access/users/:userId/enable', 'UserIdParamDto'],
      ['GET /api/access/users/:userId/roles', 'UserIdParamDto'],
      ['PUT /api/access/users/:userId/roles', 'UserIdParamDto', 'UserReassignRolesRequestDto'],
      ['POST /api/auth/login', 'AuthLoginRequestDto'],
      ['GET /api/auth/me'],
      ['GET /api/catalog/products', 'ProductGetManyQueryDto'],
      ['POST /api/catalog/products', 'ProductCreateRequestDto'],
      ['GET /api/catalog/products/:productId', 'ProductIdParamDto'],
      ['PATCH /api/catalog/products/:productId', 'ProductIdParamDto', 'ProductUpdateRequestDto'],
      ['POST /api/catalog/products/:productId/archive', 'ProductIdParamDto'],
      ['POST /api/catalog/products/:productId/publish', 'ProductIdParamDto'],
      ['GET /api/catalog/products/:productId/tags', 'ProductIdParamDto'],
      [
        'PUT /api/catalog/products/:productId/tags',
        'ProductIdParamDto',
        'ProductReplaceTagsRequestDto',
      ],
      ['GET /api/health'],
      ['GET /api/health/ready'],
      ['GET /api/ledger/entries', 'LedgerGetManyQueryDto'],
      ['GET /api/queues'],
      ['GET /api/queues/:queueName/jobs/failed', 'QueueNameParamDto', 'QueueGetFailedJobsQueryDto'],
      ['DELETE /api/queues/:queueName/jobs/failed/:jobId', 'QueueJobParamDto'],
      ['POST /api/queues/:queueName/jobs/failed/:jobId/retry', 'QueueJobParamDto'],
      ['GET /api/sales/orders', 'OrderGetManyQueryDto'],
      ['GET /api/sales/orders/:orderId', 'OrderIdParamDto'],
      ['GET /api/sales/orders/:orderId/tags', 'OrderIdParamDto'],
      ['PUT /api/sales/orders/:orderId/tags', 'OrderIdParamDto', 'OrderReplaceTagsRequestDto'],
      ['GET /api/tools/notes', 'NoteGetListQueryDto'],
      ['POST /api/tools/notes', 'NoteCreateRequestDto'],
      ['DELETE /api/tools/notes/:noteId', 'NoteIdParamDto'],
      ['GET /api/tools/notes/:noteId', 'NoteIdParamDto'],
      ['PATCH /api/tools/notes/:noteId', 'NoteIdParamDto', 'NoteUpdateRequestDto'],
      ['POST /api/tools/notes/:noteId/resolve', 'NoteIdParamDto'],
      ['GET /api/tools/notes/:noteId/revisions', 'NoteIdParamDto', 'NoteGetRevisionsQueryDto'],
      ['GET /api/tools/tags', 'TagGetManyQueryDto'],
      ['POST /api/tools/tags', 'TagCreateRequestDto'],
      ['DELETE /api/tools/tags/:tagId', 'TagIdParamDto'],
      ['GET /api/tools/tags/:tagId', 'TagIdParamDto'],
      ['PATCH /api/tools/tags/:tagId', 'TagIdParamDto', 'TagUpdateRequestDto'],
      ['GET /api/warehouse/product-stocks/:productId', 'ProductStockProductIdParamDto'],
      [
        'POST /api/warehouse/product-stocks/:productId/add',
        'ProductStockProductIdParamDto',
        'ProductStockAddRequestDto',
      ],
    ]);
  });

  describe('Health', () => {
    healthE2E.liveness();
    healthE2E.readiness();
  });

  describe('Auth', () => {
    authE2E.login();
    authE2E.me();
  });

  describe('Access', () => {
    accessE2E.execute();
  });

  describe('Ledger', () => {
    ledgerE2E.getMany();
  });

  describe('Queue', () => {
    queueE2E.getMany();
    queueE2E.getFailedJobs();
    queueE2E.retryFailedJob();
    queueE2E.deleteFailedJob();
  });

  describe('Tools', () => {
    toolsE2E.execute();
  });

  describe('Sales', () => {
    salesE2E.execute();
  });

  describe('Warehouse', () => {
    warehouseE2E.execute();
  });

  describe('Catalog', () => {
    catalogE2E.execute();
  });

  describe('AdminCreate', () => {
    adminCreateE2E.run();
  });
});
