# Acme Monolith Template

A NestJS monolith backend template: three apps on one MySQL and one Redis: `staff-app` (port 3000), `customer-app` (port 3001) and `processor-app` (port 3002). It's for anyone starting a Node service who doesn't want to figure out all over again how to lay out the code, how a request and a transaction flow, and how caching, queues, logs and traces work. Those decisions are already made here, covered by tests and described below.

**[:arrow_down: Contents](#contents)**

**Stack:**

| What for         | What                       |
| ---------------- | -------------------------- |
| Language         | TypeScript 6               |
| Runtime          | Node 26                    |
| Framework        | NestJS 12                  |
| Database         | MySQL 9, TypeORM 1         |
| Cache            | Redis 8                    |
| Queues           | BullMQ 6 on the same Redis |
| Input validation | class-validator            |
| Configuration    | Joi 18                     |
| Auth             | JWT, argon2                |
| Logs             | pino 10                    |
| Traces           | OpenTelemetry, Jaeger 2    |
| API reference    | Scalar                     |
| Tests            | Jest 30                    |
| Build            | rspack 2                   |
| Code checks      | ESLint 10, Prettier 3      |

**What you get:**

| Section | What's inside |
| --- | --- |
| [Architecture](#architecture) | three code areas, the same layers in every module, modules call each other through ports; the lint checks import rules, and specs check the rest of the structure |
| [HTTP](#http) | input validation, one error format, pagination |
| [Authorization](#authorization) | JWT, staff roles and permissions, customer registration and login |
| [Database](#database-and-transactions) | transactions, after-commit hooks |
| [Row locks](#row-locks) and [row version](#row-version) | concurrent requests to the same data: `FOR UPDATE` and `FOR SHARE` in one order with no deadlocks, a version check in the `UPDATE` itself with `If-Match` and retries on a conflict |
| [Idempotency](#idempotency) | a retry with the same `Idempotency-Key` gets the first response, and the operation runs once |
| [Caching](#caching) | cache-aside on Redis, invalidated after writes |
| [Queues](#queues) | background jobs on BullMQ with retries and a way to sort out failed ones |
| [Observability](#observability) | logs, traces, a [`correlationId`](#correlation-id) across a request and its jobs, health |
| [Configuration](#configuration) | every variable is checked against a schema, and the app won't start with bad ones |
| [API](#api) | API reference and request collections for checking by hand |
| [Security](#security) | brute-force protection, throttling, CORS and security headers, masking in responses and logs |
| [Tests](#tests) and [scripts](#scripts) | unit tests with a coverage threshold per file, e2e for every route, git hooks and CI |
| [Run in production](#run-in-production) | with compose or as separate images |

The mechanisms are shown on a [reference domain](#reference-domain), a small shop with products and stock, customer orders, an activity ledger, staff with roles and permissions, notes and tags.

The template is MIT-licensed, and its text is in `LICENSE`.

## Contents

1. [Getting started](#getting-started)
2. [Run in production](#run-in-production)
3. [Reference domain](#reference-domain)
4. [Architecture](#architecture)
5. [Mechanisms](#mechanisms)
6. [Security](#security)
7. [Task index](#task-index)

---

---

---

## Getting started

**[:arrow_up: Contents](#contents)**

Everything you need to get the project running on your machine: what to install, how to run the three apps on top of local infrastructure, how to work with migrations and tests, which scripts there are, what to do when something doesn't work, and how to turn the template into your own project. If you just want to see the project up and running, [Quick start](#quick-start) at the end has the same steps as one list of commands.

1. [What you need](#what-you-need)
2. [Run locally](#run-locally)
3. [Migrations](#migrations)
4. [Tests](#tests)
5. [Scripts](#scripts)
6. [When something doesn't work](#when-something-doesnt-work)
7. [How to start a project from the template](#how-to-start-a-project-from-the-template)
8. [Quick start](#quick-start)

---

---

### What you need

**[:arrow_up: Getting started](#getting-started)**

- Node 26.15.1 or later
- Docker with Compose

If you don't have the right Node version, install it with nvm:

```bash
# if you don't have nvm yet
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
source ~/.nvm/nvm.sh

nvm install # reads the version from .nvmrc
```

On a minimal Linux (a server, a Docker image) Node won't start without `libatomic1`. On Ubuntu and Debian:

```bash
sudo apt-get install libatomic1
```

Enable Yarn with Corepack:

```bash
npm install --global corepack # CI and the Dockerfile pin 0.37.0
corepack enable
```

Then install the dependencies:

```bash
yarn install
```

---

---

### Run locally

**[:arrow_up: Getting started](#getting-started)**

Locally the apps run on the same Docker infrastructure as the e2e tests. You bring it up, make copies of the env files, run the migrations, load the seed once, and start the three apps in watch mode. For debugging there are the same scripts, just under the inspector.

1. [Test infrastructure](#test-infrastructure)
2. [Env files](#env-files)
3. [Start](#start)
4. [Debug](#debug)

---

#### Test infrastructure

**[:arrow_up: Run locally](#run-locally)**

Development and e2e get their own infrastructure in Docker: MySQL, Redis, Jaeger and an OpenTelemetry collector. A local run and the e2e suites share it, so they share the database too. Start it: the command prints the logs of the containers and returns once they're ready, with an empty database; the containers keep running in the background. Their ports are open only on `127.0.0.1`: the passwords are published in the repository, so other machines on the network shouldn't reach them.

```bash
yarn test:e2e:infra:up
```

To remove the containers along with their data:

```bash
yarn test:e2e:infra:down
```

---

#### Env files

**[:arrow_up: Run locally](#run-locally)**

Every `.env.example` in `env/apps/` and `env/migrations/` already has everything you need to connect to the test infrastructure. For a local run you make copies of them (they're gitignored), and the `.env.test` files for e2e live right in the repo. There are no defaults: if a variable is missing or broken, the process stops with a [validation error](#configuration).

| File                       | Who reads it                                 |
| -------------------------- | -------------------------------------------- |
| `env/apps/<app>/.env`      | the app, on `yarn start:dev`                 |
| `env/apps/<app>/.env.test` | the e2e and system suites of the app         |
| `env/migrations/.env`      | `yarn migration:*`                           |
| `env/migrations/.env.test` | the migrations and seed of an e2e data reset |

Make the copies:

```bash
for dir in apps/staff-app apps/customer-app apps/processor-app migrations; do
  cp env/$dir/.env.example env/$dir/.env
done
```

---

#### Start

**[:arrow_up: Run locally](#run-locally)**

With the test infrastructure running, create the schema:

```bash
yarn migration:run
```

Load the seed data once:

```bash
yarn test:e2e:infra:seed
```

And start all three apps in watch mode:

```bash
yarn start:dev
```

[Traces](#traces) are in the Jaeger of the test infrastructure: <http://localhost:16687>.

To start one app, there's `yarn start:dev:staff-app`, `yarn start:dev:customer-app` and `yarn start:dev:processor-app`.

---

#### Debug

**[:arrow_up: Run locally](#run-locally)**

Start all three apps under the inspector in watch mode:

```bash
yarn start:debug
```

For one app, use `yarn start:debug:staff-app`, `yarn start:debug:customer-app` or `yarn start:debug:processor-app`. Each one has its own port: 9229 (`staff-app`), 9230 (`customer-app`) and 9231 (`processor-app`). Attach a Node debugger to that port on `127.0.0.1`, for example `pwa-node` of `js-debug` with `request: "attach"`. The scripts set `RSPACK_SOURCE_MAPS=true`, so the build writes `dist/apps/<app>/main.js.map` with the absolute paths of the sources, and breakpoints in the `.ts` files bind. Every other build, `yarn start:dev` and the image included, writes no maps.

---

---

### Migrations

**[:arrow_up: Getting started](#getting-started)**

The migrations live in `migrations/snapshots/`, and their SQL is written by hand: there's no generation from the [entities](#terms). The commands work with the database of `env/migrations/.env`:

| Command | What it does |
| --- | --- |
| `yarn migration:create <Name>` | creates `migrations/snapshots/<timestamp>-<Name>.ts`, where `up` and `down` each hold an empty `queryRunner.query` to fill in; the name is PascalCase |
| `yarn migration:run` | applies the migrations that haven't run yet |
| `yarn migration:revert` | reverts the last applied one, through its `down` |
| `yarn migration:show` | lists the migrations, the applied ones marked `[X]` |
| `yarn migration:cli <command>` | any other TypeORM CLI command with the same config |

For example:

```bash
yarn migration:create AddProductSku
```

---

---

### Tests

**[:arrow_up: Getting started](#getting-started)**

There are three kinds of tests. Unit tests check [cases](#terms) and the rest of the code with logic, without infrastructure: [ports](#terms) are replaced with mocks, and the coverage threshold is checked for every file. Each app has its own e2e suite: it brings up the real app, connected to MySQL and Redis from the test infrastructure, and a test case compares everything the request changed with its expectations. System suites run an API app together with `processor-app` and check the request's path end to end: from the API to what the [processor](#terms) did with the job from the queue. First come the commands to run them, then how each kind of test is built, the helpers, and the recipes.

1. [Unit tests](#unit-tests)
2. [E2E tests](#e2e-tests)
3. [How unit tests are built](#how-unit-tests-are-built)
4. [How an e2e suite is built](#how-an-e2e-suite-is-built)
5. [System suites](#system-suites)
6. [Test helpers](#test-helpers)
7. [How to add a route test](#how-to-add-a-route-test)
8. [How to check the tests](#how-to-check-the-tests)

---

#### Unit tests

**[:arrow_up: Tests](#tests)**

The unit tests don't need any infrastructure. Run them all:

```bash
yarn test:unit
```

With coverage, like CI: the [threshold](#how-unit-tests-are-built) is checked for every file of `apps`, `core` and `libs`, and the report goes to `coverage/unit`:

```bash
yarn test:unit:coverage
```

To run one file or folder, add its path:

```bash
yarn test:unit libs/toolkit
```

The specs run one at a time: the architecture specs of `spec/` create and remove temporary fixtures, and in parallel they get in each other's way.

---

#### E2E tests

**[:arrow_up: Tests](#tests)**

This command recreates the test infrastructure and runs every suite one after another, [system suites](#system-suites) included, with one report at the end. CI runs the same thing:

```bash
yarn test:e2e
```

If the infrastructure is already up, `yarn test:e2e:run` runs the same suites without recreating it. To run one suite, use its script: it resets the data first, because the tests write to the fixtures:

```bash
yarn test:e2e:staff
```

The suites are `test:e2e:staff`, `test:e2e:customer`, `test:e2e:processor`, and the system suites `test:e2e:system:staff` and `test:e2e:system:customer`, which start an API app together with `processor-app`. Each has a `:run` variant, such as `test:e2e:staff:run`, that skips the reset.

A local run and the e2e suites share the database, so both `yarn test:e2e` and the reset before a suite wipe whatever a local run wrote.

---

#### How unit tests are built

**[:arrow_up: Tests](#tests)**

A spec lives in a `spec/` folder next to its file and is named after it: `application/cases/product-core-create.case.ts` → `application/cases/spec/product-core-create.case.spec.ts`. Jest picks up every `*.spec.ts` from `apps`, `core`, `libs` and the root `spec/`.

A case is built with `new`, without Nest: each [port](#terms) is an object of `jest.fn()` with that port's methods, and the logger is `makePinoLoggerMock()` from `@acme-libs/testing`. A case's ports are [narrow](#how-modules-call-each-other), so a mock is two or three methods, not the whole API of another module:

```ts
// core/modules/src/product/application/cases/spec/product-core-create.case.spec.ts
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { ProductCoreCreateCase } from '../product-core-create.case';
import type { IProductCoreLedgerPort, IProductCoreRepositoryPort } from '../../../outbound';

describe('ProductCoreCreateCase', () => {
  let calls: string[];
  /*...*/
  let repository: jest.Mocked<IProductCoreRepositoryPort>;
  let ledger: jest.Mocked<IProductCoreLedgerPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: ProductCoreCreateCase;

  beforeEach(() => {
    calls = [];
    /*...*/
    ledger = { appendCreated: jest.fn(), appendPublished: jest.fn(), appendArchived: jest.fn() };
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    /*...*/
    logger = makePinoLoggerMock();
    createCase = new ProductCoreCreateCase(repository, ledger, transaction, logger);
  });
  /*...*/
});
```

A spec checks what the case passed to its ports and what it returned, the call order where it matters (the write and the reread in the transaction, then the ledger), and every error branch. The config turns on `restoreMocks`, so mocks reset before each test. Unit tests run in the UTC time zone.

The coverage threshold applies to each file on its own, not on average: a file that falls short of it fails `yarn test:unit:coverage` and CI. The threshold lives in `coverageThreshold` in `jest/jest-unit.config.js`. It's four numbers for lines, branches, functions and statements, all 100 out of the box. To loosen or tighten the requirement, change them there. Coverage leaves out what has no logic or what e2e checks:

- ports, tokens, enums, entities, DTOs, views (`*.view.ts`), types, interfaces, constants, commands, queries, records and `index.ts`;
- Nest modules and queue definitions;
- [repositories](#terms) and [persistence hosts](#terms): they work against a real MySQL, and e2e checks them;
- controllers and [facades](#terms): e2e checks them too;
- `main.ts`, the API reference setup, `libs/testing` and the e2e tests in `apps/*/test`.

Which specs are required regardless of coverage (library Nest modules, DTOs with validation) is in [Structure specs](#structure-specs).

---

#### How an e2e suite is built

**[:arrow_up: Tests](#tests)**

Each app has one suite. The test cases of its routes, processors and scripts run from `apps/<app>/test/app/app.e2e-spec.ts`:

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    CFG["jest-e2e.config.js<br/>the app's .env.test"] --> SPEC["app.e2e-spec.ts"]
    SPEC --> CTX["AppE2EContext<br/>app, database,<br/>Redis, tokens"]
    SPEC --> APP["checks of the whole<br/>app: schema,<br/>routes, DTOs"]
    SPEC --> G["CatalogE2E, AuthE2E, …<br/>group and feature classes"]
    G --> M["ProductE2E<br/>a method per route"]
    M --> CASES["the route's describe<br/>and its it test cases"]
    CTX -.-> M
```

1. The app's `jest-e2e.config.js` takes the shared config `jest/jest-common.e2e.config.js`: variables from `env/apps/<app>/.env.test` and the `America/New_York` time zone. Unit tests run in UTC. Code that uses the process's zone instead of UTC gets the right answer in UTC but is off by 4 or 5 hours in New York, so e2e catches it on any machine. For example, without `timezone: 'Z'` in [`OrmModule`](#database-at-startup), mysql2 reads a `TIMESTAMP` as local time. Order 601 from the seed was created at `2026-01-01 00:00:00` UTC, and `GET /api/orders` in the `customer-app` suite would return its `createdAt` as `2026-01-01T05:00:00.000Z` instead of the expected `2026-01-01T00:00:00.000Z`, so the test case fails.
2. `app.e2e-spec.ts` creates the app context, and in `beforeAll` it brings up the real app: it builds the whole `AppModule` and starts it with the same `AppBootstrap` as `main.ts`. The app connects to MySQL and Redis from the test infrastructure, which are already running by then.
3. First the suite checks the app as a whole: the process runs in `America/New_York`, the [route tables](#route-table-in-e2e) with access and DTOs match the running controllers, and no response in the app's OpenAPI document is an array. The `staff-app` suite, which knows every entity (`core/entities` and its own), also checks that the migrations give the same schema the entities describe.
4. Then it calls the group and feature classes: `catalogE2E.execute()` inside `describe('Catalog')`, which calls the methods of `ProductE2E`. One method is one route: `ProductE2E.archive()` declares `describe('POST /api/catalog/products/:productId/archive')` and that route's test cases.
5. After each test case, the suite checks that the root logger wrote no warnings. It writes them when code asks for a [`correlationId`](#correlation-id) outside a context or a request brings a non-UUID one. A warning means the test case hit something that shouldn't happen.
6. After each test case of any e2e run, the shared setup checks that no JSON response had an array as its body: [Test helpers](#test-helpers) has the details.
7. `start.e2e-spec.ts` next to it is the second file of the suite. It starts the app's real `main.ts` with settings of its own, such as those of production, and checks what the running context can't show: the log lines, the refusal of a wrong setting, the exported spans and the stop. The test cases are shared by the three apps, they're in [`StartE2E`](#test-helpers).

The context `apps/<app>/test/app/app.e2e-context.ts` gives the test cases everything they need:

- `app` for `supertest`, `dataSource` for SQL queries to the database, and a Redis client for cache keys;
- tokens of seed users, signed directly with `JwtService`, no login: `accessTokenAsAdmin`, `accessTokenAsEditor` and `accessTokenAsViewer` in `staff-app` (staff 1, 2 and 3), `accessTokenAnn`, `accessTokenBob` and `accessTokenCarol` in `customer-app` (customers 101, 102 and 103);
- the jobs the app put into queues. `processor-app` isn't running in this suite, so jobs pile up, and `extractQueueData()` takes the data of the jobs in the queue it's given and drains it. The suite of `processor-app` itself works the other way around: a test case puts a job in and waits for the processor to run it.

A test case has up to four groups of lines separated by blank lines: preparation, the `supertest` request, collecting the state, and the check. The check compares an object with what the test case read (the response status and body, database rows, queue jobs, cached values) and then, on its own, the names of everything the request changed. Here's the archiving test case from `ProductE2E.archive()`:

```ts
// apps/staff-app/test/features/catalog/modules/product/product.e2e.ts
import request from 'supertest';

import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { ProductE2EExpected } from './product.e2e.expected';

export class ProductE2E {
  /*...*/
  public archive(): void {
    describe('POST /api/catalog/products/:productId/archive', () => {
      it('should archive, queue one ledger record under the correlation id and drop the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/103/archive')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000015')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 103');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
            cache: { keys: catalogCacheKeys },
          },
        }).toEqual(ProductE2EExpected.ARCHIVE_SUCCESS);
        expect(changed).toEqual({
          database: ['product'],
          queues: ['ledger-append'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });
      /*...*/
    });
  }
  /*...*/
}
```

The preparation drains the queue the test case reads, so only the job of its own request is there, and puts a catalog page into the cache for the archive to invalidate. Its last line, `readState()`, takes a snapshot of all tables, queues and cache keys, and `changedSince()` right after the request names the ones that differ from it.

The expectations live next to the e2e class, in `product.e2e.expected.ts`:

```ts
// apps/staff-app/test/features/catalog/modules/product/product.e2e.expected.ts
import { HttpStatus } from '@nestjs/common';

export class ProductE2EExpected {
  /*...*/
  public static readonly ARCHIVE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '103',
        sku: 'SKU-0004',
        name: 'Product to archive',
        status: 'archived',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: '103',
            sku: 'SKU-0004',
            name: 'Product to archive',
            status: 'archived',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-archived:103:2',
            subjectType: 'product',
            subjectId: '103',
            action: 'product-archived',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000015',
          },
        ],
      },
      cache: { keys: [] },
    },
  };
  /*...*/
}
```

`ProductE2EExpected` has one constant per test case, named after the method and what the test case checks (`ARCHIVE_SUCCESS`, `ARCHIVE_UNKNOWN_BODY`), in the order of the test cases. Test cases that expect the same thing share a constant. Statuses are `HttpStatus` values. A field that changes from run to run is a matcher, and the rest is matched exactly: a time is `expect.any(String)` in a body and `expect.any(Date)` in a row, and a generated id is `expect.stringMatching(/^\d+$/)`.

A matcher checks only the format, so after `toEqual` a generated value gets exact checks, one `expect` each, with the value from the response on the right. Creating a product reads `MAX(id)` before the request, finds the new row by a greater `id` and compares the row and the queue job with the response:

```ts
// apps/staff-app/test/features/catalog/modules/product/product.e2e.ts
import request from 'supertest';

import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { ProductE2EExpected } from './product.e2e.expected';

export class ProductE2E {
  /*...*/
  public create(): void {
    describe('POST /api/catalog/products', () => {
      it('should create a draft and queue the ledger record under the correlation id', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM product',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000014')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0001', name: 'Created product' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT * FROM product WHERE id > ? ORDER BY id',
          [lastId],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(ProductE2EExpected.CREATE_SUCCESS);
        expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        expect(productData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `product-created:${response.body.id}`,
        );
      });
      /*...*/
    });
  }
  /*...*/
}
```

**What goes into the object.** `response` is the answer to the test case's request: `status` and `body`, and `headers` when the test case checks them. `state` is what the test case read after the request, and it's absent when only the answer matters: `database` with rows under table names, `queues` with job data, `cache` with keys (and a key's value and TTL when the test case reads them), `responses` with the answers to the test case's other requests (`me` after a login), and other values under the name of their variable, such as `jwtPayload`. A request the test case sends more than once becomes a function in the preparation. Replaying an order calls `placeOrder()` twice with the same `Idempotency-Key`: the first answer goes into `arranged`, and a separate check compares the response with it, `expect(response.body).toEqual(arrangedOrderResponse.body)`. A race sends the same request several times at once, and since the answers come in any order, they're sorted by status inside `expect`.

**What changed.** `changed` has the same parts as `state`, with names in place of data: `database` with tables, `queues` with queues, `cache` with keys. It's checked in the test case itself, by a separate `expect(changed)`. A part where nothing changed is absent, so a read and a refusal expect `{}`: a write nobody asked for fails the test case, whichever table, queue or cache key it lands in. When something did change, the test case also compares it: the rows, the jobs, the cached value.

When a route's behavior changes, its test case fails with the diff between the object and the constant. If the change is intended, update the constant and review its diff as carefully as code: it is the route's changed behavior.

Before a suite, the database is recreated and filled with the [seed](#test-data): one SQL file per table in `test/infra/seed/data`. The database isn't cleaned between test cases. Test cases use different seed rows (archiving uses product 103, publishing uses 101) so they don't get in each other's way, and where one test case relies on another's result, the call order in the suite matters. A new test case usually needs its own seed row.

---

#### System suites

**[:arrow_up: Tests](#tests)**

System suites live in `test/system/apps/<app>/`, for `staff-app` and `customer-app`. They're built the same way, but their contexts extend `SystemE2EContext` from `test/system/support`, which also brings up `processor-app` in the same process, so queue jobs really run. That way a test case checks the whole path: request → commit → queue → processor → ledger rows and product archiving. The [scheduled archiving](#scheduled-jobs) is stopped right after the start: otherwise its run every five minutes could archive the seed's products in the middle of a test case.

The processor's result doesn't show up right away, and a test case waits for it with `pollUntil`: it rereads the database every 500 ms, up to 30 times. `changedOnceProcessed()` waits the same way until no queue differs from the snapshot, and then returns the names of what the request and the processor changed together. There are few test cases, one per path through a queue: creating, publishing and archiving a product, restocking, an order that archives a sold-out product, customer registration and retrying a failed job.

---

#### Test helpers

**[:arrow_up: Tests](#tests)**

What tests of all apps share lives in `libs/testing`. [An app's context](#how-an-e2e-suite-is-built), `apps/<app>/test/app/app.e2e-context.ts`, extends the base context `E2EContext` and adds its own: tokens for seed users, a Redis client, queues.

| What | What for |
| --- | --- |
| `E2EContext` | the base e2e context: brings up the app and gives access to it, takes snapshots of the tables, queues and cache and names what changed, takes queue job data and drains queues, watches root logger warnings and responses with an array as the body, reads the running app's routes and their access, lists the responses of its OpenAPI document that are arrays, signs tokens for `staff-app` and `customer-app`, and with `timeZone()` reports the time zone the tests run in |
| `HealthE2E` | `/api/health` and `/api/health/ready` test cases shared by the three apps |
| `StartE2E` | test cases of the start and the stop of the real `main.ts`, shared by the three apps |
| `E2EFaultHelper` | runs the work under a fault: Redis refuses the named commands, a table is missing, or another caller acts right before a statement |
| `E2EPasswordHelper` | a password hash of the given number of argon2 passes, to keep a password check busy for as long as a test case needs |
| `makePinoLoggerMock` | a `PinoLogger` mock for unit specs: a `jest.fn()` for each logger method |
| `CACHE_REDIS_CLIENT_TOKEN` | the token the app keeps the cache Redis client under |

**What `E2EContext` gives you.** `init()` builds `AppModule` with `Test.createTestingModule` and starts it with the same `AppBootstrap` as `main.ts`. After that, the context has three fields:

- `app`: the running Nest app. `supertest` sends requests to its HTTP server: `request(ctx.app.getHttpServer())`.
- `moduleFixture`: the built module (`TestingModule`), where you get any of the app's providers by class or token: `ConfigService`, a queue, the Redis client. For example, the auth limit test case gets `THROTTLE_AUTH_LIMIT` through `moduleFixture.get(ConfigService)`.
- `dataSource`: the app's TypeORM `DataSource`, the same MySQL connection. Test cases use it to read rows to compare against the expectations: `ctx.dataSource.query('SELECT …')`.

You can't read the fields before `init()`: the context throws. The check is `assertInitialized()`, and the app contexts call it in their getters too. `init()` runs in `beforeAll`, and Jest runs a `describe` body earlier, while it's only collecting test cases. So the fields are read only inside `it()` and Jest hooks (`beforeAll`, `beforeEach`, `afterEach`, `afterAll`), not right in a `describe` body or in an e2e class method outside `it()`.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { PinoLogger } from 'nestjs-pino';
import { DataSource } from 'typeorm';
import type { INestApplication } from '@nestjs/common';

import type { Maybe } from '@acme-libs/toolkit';

export class E2EContext {
  public get app(): INestApplication {
    return this.e2eContextState.app;
  }
  /*...*/
  private get e2eContextState(): IE2EContextState {
    this.assertInitialized(this._e2eContextState);

    return this._e2eContextState;
  }
  /*...*/
  public async init(): Promise<void> {
    const moduleFixture = await E2EContext.compile(this.appModule);
    const dataSource = moduleFixture.get(DataSource);
    const app = await E2EContext.start(moduleFixture, this.appName);
    const jwtService = this.audience
      ? E2EContext.jwtServiceOf(moduleFixture, this.audience)
      : undefined;
    const rootLoggerWarn = jest.spyOn(PinoLogger.root, 'warn');

    await E2EContext.connectRedis(moduleFixture);

    this._e2eContextState = { app, moduleFixture, dataSource, jwtService, rootLoggerWarn };
  }
  /*...*/
  protected assertInitialized<T>(value: Maybe<T>): asserts value is T {
    if (value === undefined) {
      throw new Error('The e2e context is read before init(): use it inside it() and hooks');
    }
  }
  /*...*/
}
```

**Root logger warnings.** The root logger (`PinoLogger.root`) writes a warning in two cases: code calls `CorrelationContextHelper.current()` outside a context, or a request brings something that isn't a UUID in [`x-correlation-id`](#correlation-id). The first means the entry point didn't open a context, and test cases don't do the second, except one that checks it on purpose. `init()` puts a `jest.spyOn` spy on `PinoLogger.root.warn`, and `extractRootLoggerWarnCalls()` returns the collected calls and clears them. Pino child loggers inherit the root's `warn`, so the spy sees their calls too, but `extractRootLoggerWarnCalls()` keeps only the ones the root logger made itself. Every app's `app.e2e-spec.ts` and both system suites expect an empty list in `afterEach`, so a test case that leaves a warning behind fails. That one test case (a non-UUID `x-correlation-id` in `HealthE2E`) takes its own warning with `extractRootLoggerWarnCalls()` and checks it.

The check doesn't depend on the [log level](#logs). `.env.test` has `fatal`, and for every level below the set one pino replaces the logger's method with an empty function, so `warn` prints nothing. The spy is put on in `init()` after the app has started, on top of that empty function: the code still calls `PinoLogger.root.warn(...)`, the spy records the call and only then passes it on. That holds while nothing sets `level` after `init()`: any assignment to `level` on a pino logger, even of the same value, reassigns its methods and drops the spy.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { PinoLogger } from 'nestjs-pino';

export class E2EContext {
  /*...*/
  public extractRootLoggerWarnCalls(): unknown[][] {
    const { calls, contexts } = this.e2eContextState.rootLoggerWarn.mock;
    const warnings = calls.filter((_, index) => contexts[index] === PinoLogger.root);

    this.e2eContextState.rootLoggerWarn.mockClear();

    return warnings;
  }
  /*...*/
}
```

**Array bodies.** No response body is an array: a list goes into the `data` field of an object. `init()` puts `E2EArrayBodyRecorder` in front of the app's handlers: it wraps `res.send` and records `METHOD url status` of each JSON response whose body starts with `[`. The shared config `jest/jest-common.e2e.config.js` loads `libs/testing/src/e2e/e2e-array-body.e2e.ts` into every e2e run through `setupFilesAfterEnv`, and it expects an empty list after each test case, so a route that answers with an array fails the test case that called it. `arrayResponses()` checks the same without requests: it builds the app's OpenAPI document with `ApiDocument.create` and lists each response whose schema is `type: array` at the top level. The first test cases of every `app.e2e-spec.ts` expect an empty list.

```ts
// libs/testing/src/e2e/e2e-array-body.recorder.ts
import type { IncomingMessage, ServerResponse } from 'http';

export class E2EArrayBodyRecorder {
  /*...*/
  public static record(
    request: IncomingMessage,
    response: IE2EArrayBodyResponse,
    next: () => void,
  ): void {
    const send = response.send.bind(response);

    response.send = (body?: unknown): unknown => {
      if (E2EArrayBodyRecorder.isJsonArray(response, body)) {
        E2EArrayBodyRecorder.ANSWERS.push(
          `${request.method} ${request.url} ${response.statusCode}`,
        );
      }

      return send(body);
    };

    next();
  }
  /*...*/
}
```

**State snapshot.** `readState()` reads every row of every table, every job of every queue in each of its states and every other Redis key, and `changedSince()` compares that with a second read. The result is sorted lists of names: tables in `database`, queues in `queues`, keys in `cache`, without the parts where nothing changed. A queue that has never had a job equals an empty one. The snapshot leaves out the request counters (`throttle:*`), which every request changes, and the jobs a scheduler repeats.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { ConfigService } from '@nestjs/config';

import { CACHE_REDIS_CLIENT_TOKEN } from '../cache/cache-redis-client.token';
import { E2EStateHelper, type IE2EState, type IE2EStateChanges } from './e2e-state.helper';
import type { IE2ERedis } from './e2e-redis.interface';

export class E2EContext {
  /*...*/
  public async readState(): Promise<IE2EState> {
    const queuePrefix = this.moduleFixture.get(ConfigService).getOrThrow<string>('QUEUE_PREFIX');
    const redis = this.moduleFixture.get<IE2ERedis>(CACHE_REDIS_CLIENT_TOKEN);

    return await E2EStateHelper.read({ dataSource: this.dataSource, redis, queuePrefix });
  }

  public async changedSince(state: IE2EState): Promise<IE2EStateChanges> {
    const currentState = await this.readState();

    return E2EStateHelper.changes(state, currentState);
  }
  /*...*/
}
```

**Faults.** What a request does when something breaks is checked with the real MySQL and Redis. `withoutRedisCommands()` takes the commands away from the Redis user with `ACL SETUSER` for the time of the work, `withoutTable()` renames the table, and both put everything back in `finally`. `beforeStatement()` is for races: the first time the app sends SQL that matches the pattern, it does the other caller's action first, so the two meet in the same place on every run.

**Start of the app.** `StartE2E` loads `src/main.ts` in the process of the suite after `jest.resetModules()`, with the given variables on top of `.env.test` and port 3190. It collects what the app prints, keeps the exit code instead of exiting, and stops the app with the handlers the app put on `SIGTERM`. `production()` checks the settings of production, `limit()` the request limit, `tracing()` the spans in Jaeger, `refusal()` the exit code and the reasons of a refused start, and `withoutRedis()` the start while Redis is down. The suite of `processor-app` doesn't call the last one: that app starts listening only when Redis answers.

```ts
// apps/processor-app/test/app/start.e2e-spec.ts
import { StartE2E } from '@acme-libs/testing';

import { AppE2EContext } from './app.e2e-context';

describe('Start', () => {
  /*...*/
  const ctx = new AppE2EContext();

  const startE2E = StartE2E.of(ctx, () => jest.requireActual('../../src/main'));
  /*...*/
  startE2E.production();
  startE2E.limit();
  startE2E.tracing();
  startE2E.refusal();
});
```

The OpenTelemetry instrumentations don't work in Jest: it has no [module hooks](#traces), so the spans of HTTP, MySQL and Redis aren't there, and the test cases see only the spans the app opens itself, `cache.*`. The build check, [`yarn test:build`](#build), covers the rest.

**Queue jobs.** `staff-app` and `customer-app` put jobs into queues, but `processor-app` isn't running in their suites, so the jobs stay waiting. `extractQueueData()` gets the queue from `moduleFixture` by the name it's given (`LedgerAppendQueue.NAME`, `ProductStockPostSubtractQueue.NAME`), returns the payloads of the waiting jobs and drains the queue with `drainQueue()`. The payload type is the type argument: `extractQueueData<ILedgerAppendQueuePayload>(LedgerAppendQueue.NAME)`. A test case that reads a queue first calls `drainQueue()`, so it sees only the jobs of its own request: test cases that don't check the jobs leave them in the queue.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { getQueueToken } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';

export class E2EContext {
  /*...*/
  public async extractQueueData<TPayload>(name: string): Promise<TPayload[]> {
    const queue = this.moduleFixture.get<Queue<Job<TPayload>>>(getQueueToken(name));
    const jobs = await queue.getWaiting();

    await this.drainQueue(name);

    return jobs.map((job) => job.data);
  }

  public async drainQueue(name: string): Promise<void> {
    const queue = this.moduleFixture.get<Queue>(getQueueToken(name));

    await queue.drain();
  }
  /*...*/
}
```

**Routes and their DTOs.** `E2EContext` walks the running app's controllers and builds a `METHOD /path` string for each handler, with the `API_PREFIX` prefix. `mountedRoutes()` returns the list of routes, `routeDtos()` returns each route with the DTO classes of its path params, query and body. `routeAccess()` adds each route's access: `public` for `@Public()`, the permission code from `@RequiresPermission(...)`, otherwise `authenticated`. The first test cases of `app.e2e-spec.ts` compare the result with the [route table](#route-table-in-e2e): it's written right in that spec as `[route, access]` and `[route, ...DTOs]` arrays. `processor-app` has no auth, so its suite checks only `mountedRoutes()`: the two health routes.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { Reflector } from '@nestjs/core';

import { AuthMetadataKeyEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

export class E2EContext {
  /*...*/
  public routeAccess(): [string, string][] {
    const reflector = this.app.get(Reflector);

    return this.routes().map(({ route, targets }) => {
      const isPublic = reflector.getAllAndOverride<Maybe<boolean>>(
        AuthMetadataKeyEnum.PUBLIC,
        targets,
      );
      const permission = reflector.getAllAndOverride<Maybe<string>>(
        AuthMetadataKeyEnum.PERMISSION,
        targets,
      );

      return [route, isPublic ? 'public' : (permission ?? 'authenticated')];
    });
  }
  /*...*/
}
```

In `customer-app` the access table looks like this:

```ts
// apps/customer-app/test/app/app.e2e-spec.ts
import { AppE2EContext } from './app.e2e-context';

describe('App', () => {
  /*...*/
  const ctx = new AppE2EContext();
  /*...*/
  it('should mount these routes, each behind its access', () => {
    expect(ctx.routeAccess()).toEqual([
      ['POST /api/auth/login', 'public'],
      ['GET /api/auth/me', 'authenticated'],
      ['POST /api/auth/register', 'public'],
      ['GET /api/catalog/products', 'authenticated'],
      ['GET /api/health', 'public'],
      ['GET /api/health/ready', 'public'],
      ['GET /api/orders', 'authenticated'],
      ['POST /api/orders', 'authenticated'],
      ['GET /api/orders/:orderId', 'authenticated'],
    ]);
  });
  /*...*/
});
```

This isn't coverage: a [structure spec](#structure-specs) checks that every handler has its own test case. The table catches mistakes in the API surface that route test cases easily miss, since they send requests as the role the route is written for. A forgotten `@RequiresPermission(...)` in `staff-app` lets any staff user with a token into the route, and the table shows `authenticated` instead of a permission code. A forgotten `@Public()` locks a route that should be open. A param declared as a primitive (`@Param('id') id: string`) instead of a DTO isn't checked by [`StrictValidationPipe`](#input-validation), and the table shows `String` where the DTO should be. The table also shows a route added or removed by accident. Any of these changes the table, so the test case fails until someone fixes the table by hand, and every such change shows up in the review diff.

**Tokens.** The `staff-app` and `customer-app` contexts pass the app's [audience](#users-and-tokens) to the constructor: `staff` or `customer`. Then `init()` creates a `JwtService` with the app's `JWT_SECRET`, the `HS256` algorithm and that audience, and the app contexts use it to sign tokens for seed users without a login request. `processor-app` has no auth and no `JWT_SECRET`, so its context passes no audience, and reading `jwtService` there throws.

```ts
// libs/testing/src/e2e/e2e-context.ts
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { TestingModule } from '@nestjs/testing';

import { AuthTokenAlgorithmEnum, type AuthAudienceEnum } from '@acme-libs/kernel';

export class E2EContext {
  /*...*/
  public get jwtService(): JwtService {
    const { jwtService } = this.e2eContextState;

    if (!jwtService) {
      throw new Error('The e2e context has no audience: pass it to the constructor to sign tokens');
    }

    return jwtService;
  }
  /*...*/
  private static jwtServiceOf(
    moduleFixture: TestingModule,
    audience: AuthAudienceEnum,
  ): JwtService {
    const config = moduleFixture.get(ConfigService);
    const secret = config.getOrThrow<string>('JWT_SECRET');
    const algorithm = AuthTokenAlgorithmEnum.HS256;

    return new JwtService({ secret, signOptions: { algorithm, audience } });
  }
  /*...*/
}
```

**Redis client.** Cache test cases need to read keys in the same Redis the app writes to. The context doesn't create its own client, it takes the app's: `moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN)`. It has the same address, password and TLS from the app's `.env.test`, and it closes together with the app in `ctx.close()`. `init()` waits until it's connected: with `enableOfflineQueue: false` a command sent earlier fails at once. A client of your own would need its own setup from the same variables and its own close, or the open connection would keep Jest from exiting. Here's the `staff-app` context, with the Redis client and the tokens: `init()` assigns private fields, and the getters check them with `assertInitialized()`:

```ts
// apps/staff-app/test/app/app.e2e-context.ts
import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN, E2EContext } from '@acme-libs/testing';
import { AppModule } from '@acme-staff/app';
import type { Maybe } from '@acme-libs/toolkit';

export class AppE2EContext extends E2EContext {
  private _redis: Maybe<Redis>;
  /*...*/
  public get redis(): Redis {
    this.assertInitialized(this._redis);

    return this._redis;
  }
  /*...*/
  constructor() {
    super(AppModule, AppNameEnum.STAFF_APP, AuthAudienceEnum.STAFF);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    /*...*/
    this._accessTokenAsAdmin = this.jwtService.sign({ sub: '1' });
    this._accessTokenAsEditor = this.jwtService.sign({ sub: '2' });
    this._accessTokenAsViewer = this.jwtService.sign({ sub: '3' });
  }
  /*...*/
}
```

---

#### How to add a route test

**[:arrow_up: Tests](#tests)**

1. Write unit specs for the case, the [aggregate](#terms) and the DTOs with validation in `spec/` next to each file, up to the coverage threshold.
2. Put the e2e class at the controller's path. A [feature](#terms) controller in `apps/<app>/src/features/<feature>/` → `apps/<app>/test/features/<feature>/<feature>.e2e.ts`, a [group](#terms) feature `features/<group>/modules/<feature>/` → `apps/<app>/test/features/<group>/modules/<feature>/<feature>.e2e.ts`.
3. Add a method named after the controller handler to the class, and inside it `describe('<METHOD> /api/<path>')` and `it` test cases. In each of them, call `readState()` right before the request and `changedSince()` right after it, and compare its result in a separate `expect(changed)`. Put the expectations into `<feature>.e2e.expected.ts` next to the class, one constant per test case.
4. Call the method from the group class or from `app.e2e-spec.ts`.
5. If the test case needs its own data, add rows to the seed SQL.
6. Update the route tables in `app.e2e-spec.ts` and run the app's suite, for example `yarn test:e2e:staff`.

You can't skip steps 2–4: a [structure spec](#structure-specs) checks that every handler has a method with a test case in the e2e class and that the suite calls that method.

What to check in e2e and what in a unit spec:

- e2e: the success of the route and everything a mock can't show. That's locks and rollbacks, a unique index, the rows, order and pages of a query, repeated jobs, response headers, and the branches of the files that [coverage leaves out](#how-unit-tests-are-built): repositories, persistence hosts, controllers, facades and Nest modules;
- a unit spec: every rule of a DTO, every refusal of the domain, and what a case or an adapter does when a port or a client fails. The route table already shows which DTOs a route takes, so a separate e2e test case per rule isn't needed.

**[:grey_question: Task index](#task-index)**

---

#### How to check the tests

**[:arrow_up: Tests](#tests)**

- Change the `Product created` log text in `ProductCoreCreateCase` and run `yarn test:unit core/modules/src/product`: the case's spec fails.
- Remove the `this.productE2E.archive()` call from `CatalogE2E` and run `yarn test:unit spec/modules/e2e-endpoints`: the structure spec says the `staff-app` suite doesn't run `ProductE2E.archive`.
- Remove a field from `toSnapshot()` in `ProductAggregate`, for example `updatedAt`, and run `yarn test:e2e:staff`: the product routes' test cases fail with a diff against the `ProductE2EExpected` constants. The response is what `toSnapshot()` returns; `ProductResponseDto` only describes it for the types and OpenAPI, so removing a field from the DTO fails no test case.
- Change the type in `@ApiOkResponse` of `ProductController.getOne` to an array, `{ type: [ProductResponseDto] }`, and run `yarn test:e2e:staff`: the `arrayResponses()` test case of `app.e2e-spec.ts` names `GET /api/catalog/products/{productId} 200`.

**[:grey_question: Task index](#task-index)**

---

---

### Scripts

**[:arrow_up: Getting started](#getting-started)**

[Running](#run-locally), [migrations](#migrations) and [tests](#tests) are covered above. Here are the rest of the `package.json` scripts, the git hooks, CI and dependency updates.

1. [Code checks](#code-checks)
2. [Build](#build)
3. [Test data](#test-data)
4. [Git hooks](#git-hooks)
5. [CI](#ci)
6. [Dependency updates](#dependency-updates)
7. [The `scripts/` folder](#the-scripts-folder)

---

#### Code checks

**[:arrow_up: Scripts](#scripts)**

| Script | What it does |
| --- | --- |
| `yarn format` | prettier rewrites every file |
| `yarn format:check` | prettier only checks, like in CI |
| `yarn lint:fix` | ESLint with autofix: the order of imports, exports, class members and so on |
| `yarn typecheck` | TypeScript over the apps, core and libs, plus `migrations`, `scripts`, `test/infra` and `test/system`. The pre-push [git hook](#git-hooks) runs it too |
| `yarn lint` | what the pre-commit git hook runs; you usually don't need it by hand |
| `yarn lint:all` | ESLint over the whole repository, architecture lint included; any warning is an error. The pre-commit git hook runs it too when the commit changes `eslint.config.mjs`, files in `lint/`, `tsconfig.json` or `package.json` |

---

#### Build

**[:arrow_up: Scripts](#scripts)**

Build all three apps:

```bash
yarn build
```

One at a time: `yarn build:staff-app`, `yarn build:customer-app` and `yarn build:processor-app`. rspack does the build: each app becomes one file, `dist/apps/<app>/main.js`, with no source maps (they're on only in `start:debug:*`). The code in it isn't minified: the minimizer in `rspack.config.js` only prints it back with indentation and drops the comments. The build checks TypeScript against the app's `tsconfig.app.json`, so a type error fails the build.

`yarn start:prod:<app>` runs the build output; it's just `node dist/apps/<app>/main.js`, with no `--env-file` flag. [`ConfigSetupModule`](#configuration-at-startup) still reads the settings from `env/apps/<app>/.env`, but the [tracer starts before Nest](#observability-at-startup) and sees only the process environment: without `OTEL_SDK_DISABLED=false` in the environment, there are no traces. The [Docker image](#run-in-production) from the `Dockerfile` runs `node --env-file-if-exists=env/apps/<app>/.env`, so it doesn't have this problem.

Check that the build output starts:

```bash
yarn test:build
```

The command builds the three apps, resets the test infrastructure's data and starts `dist/apps/<app>/main.js` one app at a time with the settings from `env/apps/<app>/.env.test`. It waits up to 30 seconds for a 200 from [`GET /api/health/ready`](#health), then stops the app. If an app exits early, doesn't become ready or doesn't stop, the command fails and prints the app's output. `yarn test:build:run` does the same with the existing build and no data reset.

Unit tests and e2e don't replace this check: they run the sources through `ts-jest`, not the build. In the build, two classes that import each other can crash the app before it even reads its settings: `ReferenceError: Cannot access '<class>' before initialization`.

---

#### Test data

**[:arrow_up: Scripts](#scripts)**

| Script | What it does |
| --- | --- |
| `yarn test:e2e:infra:reseed` | recreates the database, flushes all of Redis, runs the migrations and the seed, without restarting the containers |
| `yarn test:e2e:infra:seed` | the seed only: the SQL files in `test/infra/seed/data`, one per table |
| `yarn test:e2e:infra:reload` | `down` and `up`: fresh containers with an empty database |

The seed is the e2e fixtures: staff users with roles, customers, products, stock, orders, notes and tags. It's also handy for filling the database for a local run. Keep in mind that local runs and e2e share the database and Redis: `reseed` wipes everything a local run wrote. Flushing Redis also deletes the schedules of the [scheduled jobs](#scheduled-jobs), and `processor-app` registers them only at startup: restart it after `reseed`.

---

#### Git hooks

**[:arrow_up: Scripts](#scripts)**

The hooks are set up automatically on `yarn install`: the `postinstall` script in `package.json` runs `husky`, which sets `core.hooksPath=.husky/_` in the repository's git config. From then on, git calls `.husky/pre-commit` and `.husky/pre-push` before a commit and a push. The script is written as `husky || true`, so the install doesn't fail where there's no git repository, for example while building the Docker image: `.git` isn't copied into it.

- **Before a commit:** `yarn lint`. Prettier rewrites the staged files, and ESLint with autofix goes over the staged `.ts` files. If the commit changes `eslint.config.mjs`, files in `lint/`, `tsconfig.json` or `package.json`, `yarn lint:all` also runs over the whole repository: a rule change can break files that aren't in the commit.
- **Before a push:** `yarn typecheck`.

---

#### CI

**[:arrow_up: Scripts](#scripts)**

`.github/workflows/ci.yml` runs on every push, on the Node version from `.nvmrc`. The steps run one after another, each waiting for the one before:

1. `yarn lint:all` and `yarn format:check`;
2. `yarn typecheck`;
3. `yarn build`;
4. `yarn test:unit:coverage` with the coverage threshold;
5. `yarn test:e2e`, which brings up the test infrastructure right in the runner, and then [`yarn test:build`](#build) on the same infrastructure.

One more job, `image`, starts after `yarn build`, alongside the unit tests. It writes [production env files](#production-env-files) with passwords generated on the spot, builds the migrations and `staff-app` images, and starts them with MySQL and Redis from the root [`docker-compose.yml`](#with-compose). The job fails and prints the container logs if the migrations exit with a non-zero code or `staff-app` doesn't answer 200 to [`GET /api/health/ready`](#health). The `Dockerfile` is the same for all three apps, so the other two images aren't built, and `yarn test:build` checks that all three builds start.

The `audit` job runs on its own, and nothing waits for it: a new vulnerability shows up without a change in the code, and it shouldn't hide the test results. It runs `yarn npm audit --all --recursive --severity high --no-deprecations`, which checks every package in `yarn.lock`, the dependencies of dependencies included, and fails on vulnerabilities of `high` severity and above. If it fails:

1. Update the package. One that came in through another package is updated with `yarn up -R <package>`, as long as the version range of that other package allows the fixed version. If it doesn't, update the package that brings it in: `yarn why <package>` shows which one.
2. If there's no fixed version yet, or it can't be used, add the `ID` from the report to `npmAuditIgnoreAdvisories` in `.yarnrc.yml` and remove it once the package is updated. There are no such exceptions right now.

The actions in `ci.yml` are pinned to a full commit hash, with the version in a comment next to it: a tag can be moved to another commit, a hash can't.

It's worth running the same locally before a push: if CI fails at step three, it never gets to the tests.

---

#### Dependency updates

**[:arrow_up: Scripts](#scripts)**

Every day Dependabot looks for new versions at least a day old and opens pull requests with them, and [CI](#ci) runs on each one. The settings are in `.github/dependabot.yml`:

| What it updates | Pull requests |
| --- | --- |
| packages from `package.json` | one for all minor and patch versions, and a separate one for each major version |
| actions in `ci.yml` | one per action: the commit hash and the version in the comment change together |
| the Node image in the `Dockerfile` | one for all the build stages |
| images in the root `docker-compose.yml` and in `test/infra/docker/docker-compose.yml` | one for both files, so that development and e2e stay on the same versions |

The titles start with `build(deps)`, or with `build(deps-dev)` if only `devDependencies` change.

Dependabot skips two updates, listed under `ignore`:

- TypeScript 7 and newer: `typescript-eslint`, `ts-jest` and `@nestjs/swagger` don't support it yet. Remove the entry once they do;
- MySQL 9.8 and newer: 9.7 is a long-term support (LTS) release, and the template stays on it.

Some versions are updated by hand:

- **Node.** Dependabot changes the version only in the `Dockerfile`, and the [structure spec](#structure-specs) fails such a pull request. Put the same version in `.nvmrc` in the same branch.
- **Yarn and Corepack.** The Yarn version is in `packageManager` in `package.json`, the Corepack version is in `ci.yml` and in the `Dockerfile`.

---

#### The `scripts/` folder

**[:arrow_up: Scripts](#scripts)**

| File | What it is |
| --- | --- |
| `scripts/bash/start-dev.sh` | `yarn start:dev` and `yarn start:debug`: starts the three apps together and stops all three on `Ctrl+C` or when one of the `yarn start:<mode>:<app>` processes exits; if an app itself crashes, `nest start --watch` restarts it after the next file change, and the other two keep running |
| `scripts/node/e2e-run.ts` | `yarn test:e2e:run`: runs the suites one by one and prints one results table |
| `scripts/node/build-check.ts` | `yarn test:build:run`: starts the [build](#build) of each app and waits until it's ready |
| `scripts/node/migration-create.ts` | `yarn migration:create <Name>`: a migration in `migrations/snapshots` with an empty query in `up` and `down` |
| `scripts/node/admin-create.ts` | creates the [first admin](#first-administrator) |
| `scripts/node/project-rename.ts` | `yarn project:rename <name>`: [renames the project](#rename-the-project) |

The TypeScript scripts run straight through `node`, with no build: Node 26 strips the types on its own.

---

---

### When something doesn't work

**[:arrow_up: Getting started](#getting-started)**

Common failures: what you see, why, and what to do. The details are behind the link in the last column.

**Startup**

| What you see | Why | What to do | More |
| --- | --- | --- | --- |
| Node won't start on a minimal Linux | `libatomic1` is missing | `sudo apt-get install libatomic1` | [What you need](#what-you-need) |
| startup fails with `Config validation error:` | a variable is missing or its value fails the schema, like a `JWT_SECRET` shorter than 32 characters | compare the env file with `.env.example`; the error lists all the variables at once | [Configuration at startup](#configuration-at-startup) |
| the local run's data is gone after e2e | the local run and e2e share the database, and the reset before a suite recreates it with the seed, and the test cases write on top | get a clean seed back: `yarn test:e2e:infra:reseed` | [E2E tests](#e2e-tests) |
| local traces aren't in Jaeger | you're looking at the wrong Jaeger: the test infrastructure's is on port 16687 | open <http://localhost:16687> | [Start](#start) |
| the build crashes with `ReferenceError: Cannot access '<class>' before initialization` | classes import each other, and one is read before it's created; with entities, it's the type of a `@ManyToOne` field | wrap the field's type in `Relation<>` from `typeorm` | [Build](#build) |
| no traces after `yarn start:prod:<app>` | `start:prod` runs without `--env-file`, so the tracer doesn't see `OTEL_*` from the file | pass `OTEL_*` through the process environment or run the Docker image | [Build](#build) |
| `GET /api/health/ready` answers 503 | MySQL or Redis didn't answer within a second | check that they're running and the addresses in the env file are right | [Health](#health) |

**Queues and data**

| What you see | Why | What to do | More |
| --- | --- | --- | --- |
| ledger entries don't show up, jobs pile up in `waiting` | `processor-app` isn't running, or the apps have different `QUEUE_PREFIX` values | start `processor-app`, make `QUEUE_PREFIX` the same | [Queue settings](#queue-settings) |
| `/api/queues/:queueName/...` answers 400 `VALIDATION_FAILED` for `queueName` | the queue name came with the prefix | write `ledger-append`, not `acme:queue:ledger-append` | [When a job fails](#when-a-job-fails) |
| the customer catalog shows old data | the page was read right before a write, or Redis was down when the cache was being invalidated | wait for the catalog TTL: that's the most it can lag | [Invalidation after a write](#invalidation-after-a-write) |

**API responses**

| What you see | Why | What to do | More |
| --- | --- | --- | --- |
| 401 on requests with a token | the token expired, was issued by another app (`aud`), or the user is disabled | log in again in the right app; a disabled staff user is enabled by an administrator | [Authorization on a request](#authorization-on-a-request) |
| 403 `Insufficient permissions` | the staff user's roles don't have the route's permission | give them a role with that permission through `/api/access` | [Staff permissions](#staff-permissions) |
| 409 `ROLE_OWN_ACCESS_LOST` or `USER_OWN_ACCESS_LOST` | this change would take `access:manage` from you, or another administrator has just taken it | ask another staff user with `access:manage` to make it | [Staff permissions](#staff-permissions) |
| 409 `USER_SELF_DISABLE` | you're disabling yourself | ask another staff user with `access:manage` to do it | [Staff permissions](#staff-permissions) |
| 409 `PRODUCT_OUT_OF_STOCK` | you're publishing a draft or an archived product with zero or less in stock | restock it, then publish | [Product lifecycle](#product-lifecycle) |
| 412 `VERSION_MISMATCH` | `If-Match` has a stale version: the row was already changed | reread the object and send its new `version` | [Row version](#row-version) |
| 409 `IDEMPOTENCY_KEY_IN_FLIGHT` on every retry | the first request is still running, or its process died and the key got stuck in `in_flight` | retry later, `Retry-After` gives the pause: the purge removes a stuck key | [Stuck and old keys](#stuck-and-old-keys) |
| 422 `IDEMPOTENCY_KEY_REUSED` | the key was already spent on another operation | a new action needs a new key | [What retries get back](#what-retries-get-back) |
| 429 `TOO_MANY_REQUESTS` | this IP went over the throttling limit | wait as many seconds as `Retry-After` says (`Retry-After-auth` for login) | [Throttling](#throttling) |
| the browser reports a CORS error | the page's origin isn't in `HTTP_CORS_ORIGINS` | add the origin to `HTTP_CORS_ORIGINS` | [CORS and security headers](#cors-and-security-headers) |

**Tests and code checks**

| What you see | Why | What to do | More |
| --- | --- | --- | --- |
| an e2e test case fails with a diff between its object and a constant from `*.e2e.expected.ts` | the route answers or writes something other than the constant says | if the change is intended, update the constant and review its diff | [How an e2e suite is built](#how-an-e2e-suite-is-built) |
| `yarn lint:all` says a file doesn't fall into any category | the file is in a folder the architecture lint doesn't know | put it in an existing [layer](#terms) or add a category | [Architecture lint](#architecture-lint) |
| `yarn test:unit:coverage` fails on the threshold | some file is covered below the threshold | add specs for the uncovered branches from the `coverage/unit` report | [How unit tests are built](#how-unit-tests-are-built) |

---

---

### How to start a project from the template

**[:arrow_up: Getting started](#getting-started)**

1. [Rename the project](#rename-the-project)
2. [Remove the reference domain](#remove-the-reference-domain)

---

#### Rename the project

**[:arrow_up: How to start a project from the template](#how-to-start-a-project-from-the-template)**

The name `acme` is in about a thousand files, and one command changes it everywhere. If the test infrastructure is up, stop it first with `yarn test:e2e:infra:down`: after the rename it's another Compose project on the same ports.

```bash
yarn install
yarn project:rename my-shop
```

The new name is in kebab-case, starts with a letter and is at most 28 characters long: MySQL allows 32 in a user name, and the [separate app user](#security-in-production) has `_app` added to it. The script makes the other forms itself:

| Before | After | Where |
| --- | --- | --- |
| `acme` | `my-shop` | import aliases `@my-shop-libs`, the architecture lint, Compose projects and volumes, the MySQL user, the Redis key and queue prefixes |
| `acme-monolith-template` | `my-shop` | the package name |
| `acme_db` | `my_shop_db` | the database |
| `ACME_*` | `MY_SHOP_*` | shell variables in the examples of this README |
| `ACME` | `My Shop` | the titles in the [API reference](#api-reference) and of this README |

The script changes only files git tracks and won't start with uncommitted changes, so the whole rename is one diff. Then it runs `yarn install`, `yarn lint:fix` and prettier: the name in `yarn.lock` and the line lengths change. If `acme` is somewhere in a form the script has no rule for, it prints these places and changes nothing. Rewrite them or add a rule to `renamerOf` in `scripts/node/project-rename.ts`.

After the rename:

1. Run `yarn typecheck`, `yarn lint:all` and `yarn test:unit`, look through the diff and commit it.
2. Create the [env files](#env-files) again from `.env.example`: git doesn't track `.env`, so the old name stays there.
3. Bring the test infrastructure up again: `yarn test:e2e:infra:up`.
4. Delete `scripts/node/project-rename.ts`, its line in [the `scripts/` folder](#the-scripts-folder), the `project:rename` command in `package.json` and this section. The name `acme` is left only in the script and here.

---

#### Remove the reference domain

**[:arrow_up: How to start a project from the template](#how-to-start-a-project-from-the-template)**

A new project doesn't need the [shop](#reference-domain). The catalog, orders, stock, notes and tags go. Sign-in and sign-up, staff users with roles and permissions, the ledger, queues, idempotency, the cache and health stay.

The order below goes from the code that uses the domain to the shared code under it, so `yarn typecheck` passes after every step. Commit each step separately: about nine hundred files are deleted, and about sixty are edited. The [Git hooks](#git-hooks) fix the import order and formatting.

1. `customer-app`. Delete `catalog` and `order` in `src/features` and `test/features`. Remove them from `features/index.ts` in both places, from `AppModule` and from `test/app/app.e2e-spec.ts`: the routes, the DTOs and the `describe` blocks.
2. `processor-app`. Delete `product-sold-out-archive` and `product-stock-post-subtract` in `src/processors` and `test/processors`. Remove them from `processors/index.ts` in both places, from `AppModule`, and from `app.e2e-spec.ts` and `app.e2e-context.ts` in `test/app`.
3. `staff-app`. Delete the groups `catalog`, `sales`, `tools` and `warehouse` in `src/features` and `test/features`, and `tag` in `src/common/modules` and `src/contracts`. Remove them from the same places as in `customer-app` and from `common/modules/index.ts`. In the `queue` feature, remove `ProductStockPostSubtractQueue` from `QueueModule`, `QueueRegistryAdapter`, its spec and the e2e test.
4. System suites. In `test/system/apps`, delete `order` in `customer-app/features`, and `catalog` and `warehouse` in `staff-app/features`. Remove them from `features/index.ts` and `app-system.e2e-spec.ts`.
5. `core`. Delete `product` and `product-stock` in `core/modules/src` and `core/contracts/src`, and `product-stock-post-subtract.queue.ts` in `core/queues/src/definitions` with its line in `index.ts`. Delete their four projects from `nest-cli.json`.
6. Tables:
   - delete `order` and `product` in `core/entities/src`, and `note` and `tag` in `apps/staff-app/src/common/entities`. Remove them from the `index.ts` of both and from `app/setup/entities/index.ts` of each app;
   - delete the migrations `CreateProductSchema`, `CreateOrderSchema`, `CreateNoteSchema` and `CreateTagSchema`. In `StoreTimestampsWithMilliseconds`, delete the `product_stock`, `note` and `tag_subject` queries from `up` and `down`;
   - delete the seed files of the eight tables in `test/infra/seed/data`: `product`, `product_stock`, `order`, `order_product`, `note`, `note_revision`, `tag` and `tag_subject`.
7. Shared values:
   - delete the `PRODUCT_*`, `ORDER_*` and `TAG_*` values in `PermissionCodeEnum`, the `PRODUCT` and `ORDER` values in `LedgerActionEnum` and `LedgerSubjectTypeEnum`, the `PRODUCT_*` values in `QueueNameEnum` and `RETRYABLE_QUEUE_NAMES`, and `product` and `product-stock` in `core/domain/src` with their two projects in `nest-cli.json`;
   - `yarn typecheck` lists the DTO examples and specs that used them: put in the values that are left;
   - `yarn typecheck` doesn't see codes written as strings. Replace them in `staff_role_permissions.sql`, in `role-create.request.dto.spec.ts` and in the `permission` and `role` e2e tests of `staff-app`;
   - rewrite the app descriptions in `libs/openapi/src/api-document/api-document.ts` and the example in `libs/http/src/errors/error.response.dto.ts`.
8. `.http/`. Delete `catalog` and `order` in `customer-app`, and `catalog`, `sales`, `tools` and `warehouse` in `staff-app`. Update the permissions and queues in the `access/role` and `queue/get-many` requests.
9. [Structure specs](#structure-specs). `required-specs.spec.ts` and `e2e-endpoints.spec.ts` in `spec/modules` and `spec/architecture/apps/common/entities.spec.ts` take domain files as examples: put in files that are left, for example those of the `role` module.
10. This README. Delete [Reference domain](#reference-domain) and this section. The other sections quote the domain code as examples: keep the ones you need and replace the quotes with your own code as it appears.

The migrations are deleted because the new project hasn't been deployed anywhere yet. Recreate the database of the test infrastructure with `yarn test:e2e:infra:reseed`. If the project already has a database you need to keep, leave the old migrations and drop the tables in a new one, from `yarn migration:create`, in this order: `note_revision`, `note`, `tag_subject`, `tag`, `product_stock`, `order_product`, `order`, `product`.

At the end, run `yarn typecheck`, `yarn lint:all`, `yarn build`, `yarn test:unit` and `yarn test:build`, and then the [e2e tests](#e2e-tests) of the three apps.

Some code has no users after that. Leave it for your first feature, its own specs still check it:

- [idempotency](#idempotency): the `idempotency` core module, `@IdempotencyKey()` and `@ApiIdempotencyKeyHeader()`. The table stays too, and `processor-app` keeps cleaning it;
- the [row version](#row-version): `VersionedEntity`, `@IfMatch()`, `@ApiIfMatchHeader()` and `OccRetryHelper`;
- the [cache](#caching): only the health check uses it, and nothing reads `CACHE_TTL_MS_DEFAULT`.

`scripts/node/admin-create.ts` needs no changes: it gives the admin only `access:manage`. The word `product` stays in the ledger seed, in some specs and in the ledger and queue e2e tests as a plain string, and nothing depends on it.

---

---

### Quick start

**[:arrow_up: Getting started](#getting-started)**

From a clone to a health response, with Node 26.15.1 and Docker ([What you need](#what-you-need)):

```bash
nvm install
npm install --global corepack && corepack enable
yarn install
yarn test:e2e:infra:up
for dir in apps/staff-app apps/customer-app apps/processor-app migrations; do
  cp env/$dir/.env.example env/$dir/.env
done
yarn migration:run
yarn test:e2e:infra:seed
yarn start:dev
```

Once all three apps have started, in another terminal:

```bash
curl http://localhost:3000/api/health
```

You get `200` with `status: ok`. `customer-app` answers on port 3001, `processor-app` on 3002, and the `staff-app` API reference is at <http://localhost:3000/api/reference>. What each command does is in [Run locally](#run-locally).

---

---

---

## Run in production

**[:arrow_up: Contents](#contents)**

There are two ways. If everything lives on one machine, the root `docker-compose.yml` builds the images, starts MySQL, Redis, Jaeger and an OpenTelemetry collector, applies the migrations and starts the three apps. If you already have MySQL, Redis and a collector elsewhere (a cloud database, for example), and an orchestrator (Kubernetes, ECS) runs the images or CI builds them and pushes them to a registry, you don't need Compose: you build and run the images yourself. Both ways use the same env files.

1. [Production env files](#production-env-files)
2. [With Compose](#with-compose)
3. [Without Compose](#without-compose)
4. [First administrator](#first-administrator)
5. [Stopping an app](#stopping-an-app)
6. [Several copies](#several-copies)
7. [Orchestrator probes](#orchestrator-probes)
8. [Rolling out a new version](#rolling-out-a-new-version)

---

---

### Production env files

**[:arrow_up: Run in production](#run-in-production)**

The apps and the migrations read the `.env` files of `env/`, mounted read-only into their containers. These are the same files a local run uses, so on a developer machine the production values replace the local ones. Create them from the examples:

```bash
for dir in apps/staff-app apps/customer-app apps/processor-app migrations; do
  cp env/$dir/.env.example env/$dir/.env
done
```

Change these values in the env files. "Apps" means the three `env/apps/<app>/.env` files, "migrations" means `env/migrations/.env`:

| Variable | Value | Files |
| --- | --- | --- |
| `NODE_ENV` | `production` | apps |
| `API_USE_API_REFERENCE` | `false` | apps |
| `DATABASE_HOST` | `mysql` | apps and migrations |
| `DATABASE_PORT` | `3306` | apps and migrations |
| `DATABASE_PASSWORD` | the value of `MYSQL_PASSWORD` | apps and migrations |
| `REDIS_HOST` | `redis` | apps |
| `REDIS_PORT` | `6379` | apps |
| `REDIS_PASSWORD` | the value of `REDIS_SERVER_PASSWORD` | apps |
| `JWT_SECRET` | 32 characters or more, a different secret in each app, not the one from `.env.example` | `staff-app`, `customer-app` |
| `OTEL_SDK_DISABLED` | `false` | apps |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://otel-collector:4318` | apps |
| `OTEL_RESOURCE_ATTRIBUTES` | `deployment.environment=production` | apps |

Without Compose, put the addresses of your MySQL, Redis and collector instead of `mysql`, `redis` and `otel-collector`, with their ports and passwords. Without a collector, set `OTEL_SDK_DISABLED=true`.

[Security in production](#security-in-production) covers what else to set up in production for security: TLS to MySQL and Redis, a separate database user for the apps, the trusted proxies and CORS.

If you change `AUTH_ARGON2_*` in `env/apps/staff-app/.env`, set the same values in `env/migrations/.env`: they hash the password of the first administrator.

---

---

### With Compose

**[:arrow_up: Run in production](#run-in-production)**

Create the file with the passwords of the database and Redis, and fill in its three values:

```bash
cp env/compose/.env.example env/compose/.env
```

Build and start everything. Every `docker compose` command of this stack takes this file:

```bash
docker compose --env-file env/compose/.env up --build --detach
```

The services start in this order:

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    MY[("mysql")] -- "healthy" --> MIG["migrations<br/>migrates and exits"]
    MIG -- "code 0" --> APPS["staff-app, customer-app,<br/>processor-app"]
    MY -- "healthy" --> APPS
    RE[("redis")] -- "healthy" --> APPS
    JA["jaeger"] --> COL["otel-collector"]
```

An arrow means "starts after": MySQL and Redis must pass their healthcheck, and the `migrations` container must exit with code 0. The collector waits only for Jaeger, and the apps don't wait for the collector: [spans](#traces) sent before it starts are lost, while the apps keep working.

All services are on one `backend` network and find each other by service name: `mysql`, `redis`, `otel-collector`. Their ports are published only on `127.0.0.1`, so they open from the machine itself but not from other machines:

| Service                                      | Port                                          |
| -------------------------------------------- | --------------------------------------------- |
| `staff-app`, `customer-app`, `processor-app` | 3000, 3001, 3002                              |
| `mysql`                                      | 3306                                          |
| `redis`                                      | 6379                                          |
| `jaeger`                                     | 16686, the trace UI: <http://127.0.0.1:16686> |
| `otel-collector`                             | 4317, 4318                                    |

To open an app to other machines, put a proxy on the same machine, nginx for example, and point it at `127.0.0.1:<port>`. Docker forwards the published port through the gateway of the `acme_backend` network, so the app sees the gateway's address, not `127.0.0.1`: put it in `HTTP_TRUSTED_PROXIES` in that app's env file. `docker network inspect acme_backend --format '{{range .IPAM.Config}}{{.Gateway}}{{end}}'` prints it, and it can change once `docker compose down` removes the network. Without a proxy, remove `127.0.0.1:` from the app's `ports` in `docker-compose.yml` and leave `HTTP_TRUSTED_PROXIES` empty. Don't combine an open port with trusted proxies: a request that goes around the proxy can fake its IP in `X-Forwarded-For` and get past the [request limits](#throttling).

Each app answers `GET /api/health` on its port, and Docker itself checks it every 10 seconds with the `HEALTHCHECK` from the `Dockerfile`:

```dockerfile
# Dockerfile
# ...
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=3 \
  CMD node --env-file-if-exists=env/apps/$APP_NAME/.env -e "fetch('http://127.0.0.1:' + process.env.PORT + '/' + process.env.API_PREFIX + '/health').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"
# ...
```

The apps have no `restart` policy, so Compose won't restart a container that crashed or went unhealthy.

MySQL and Redis keep their data not in the containers but in the named Docker volumes `acme_mysql-data` and `acme_redis-data`. The volumes survive `restart`, `down` and `up --build`, and `docker volume inspect acme_mysql-data` shows where one lives on disk. `docker compose down -v` removes them, and so do `docker volume rm` and `docker volume prune`, taking the database and the queues with them. Redis isn't just a cache here: it holds the [queue jobs](#queues) `processor-app` hasn't run yet and the failed ones. That's why Redis runs with `--appendonly yes`:

```yaml
# docker-compose.yml
services:
  # ...
  redis:
    image: redis:8.12.2-alpine
    command: ['sh', '-c', 'exec redis-server --requirepass "$$REDISCLI_AUTH" --appendonly yes']
    # ...
    volumes:
      - redis-data:/data
    # ...
```

Without that flag, Redis keeps data in memory and only now and then saves a snapshot to disk: by default once an hour if anything changed, and more often if a lot changed. Everything after the last snapshot is lost on a crash. With the flag, Redis appends every write command to a log file in `/data/appendonlydir` and flushes it to disk once a second, and on startup it restores the data by replaying the log. So a crash loses at most the last second of writes.

A volume doesn't protect you from losing the disk, so dump the database off the machine regularly:

```bash
docker compose --env-file env/compose/.env exec -T mysql \
  sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot \
    --single-transaction --set-gtid-purged=OFF acme_db' \
  > acme_db.sql
```

When the stack is up, create the [first administrator](#first-administrator); you do it only once.

---

---

### Without Compose

**[:arrow_up: Run in production](#run-in-production)**

The `Dockerfile` builds two images: the app and the migrations. The app image has the compiled app and its dependencies; `APP_NAME` picks which of the three apps to build:

```bash
docker build --build-arg APP_NAME=staff-app --tag acme-staff-app .
```

The migrations image has the `migrations/` folder and the `admin-create` script, with no app code; by default it applies the migrations and exits. The migrations get an image of their own because they run once before the apps start, not in every copy, and under a user with schema privileges the apps don't need:

```bash
docker build --target migrations --tag acme-migrations .
```

First apply the migrations and wait for the container to exit with code 0:

```bash
docker run --rm \
  --volume "$PWD/env/migrations/.env:/app/env/migrations/.env:ro" \
  acme-migrations
```

Create the [first administrator](#first-administrator); you do it only once.

Then start the apps, each with its own env file and port:

```bash
docker run --rm \
  --volume "$PWD/env/apps/staff-app/.env:/app/env/apps/staff-app/.env:ro" \
  --publish 127.0.0.1:3000:3000 \
  acme-staff-app
```

The port opens only from the machine itself, as with [Compose](#with-compose), and the same rules apply for opening an app to other machines: a proxy on the same machine, or `--publish 3000:3000` with an empty `HTTP_TRUSTED_PROXIES`.

---

---

### First administrator

**[:arrow_up: Run in production](#run-in-production)**

Staff, roles and permissions in `staff-app` are set up through `/api/access`, and that takes the `access:manage` permission. It's a chicken-and-egg problem: you need a staff user with that permission to create one. So a separate script, `scripts/node/admin-create.ts`, creates the first one. It lives in the migrations image and runs without Nest: it reads `env/migrations/.env`, checks it against a schema and writes straight to the database. Run it after the migrations, once the tables exist.

In one transaction, the script:

1. Hashes the password with argon2id using `AUTH_ARGON2_*` from the same file and inserts the staff user into `staff_user`.
2. Creates the `admin` role or takes the existing one with that name.
3. Grants the role the `access:manage` permission and assigns it to the staff user.

If a staff user with that email already exists, the insert fails on the unique index, the transaction rolls back and nothing changes in the database. The role is reused, so the script can also create another administrator with a different email, for example if the first one's password is lost.

The script needs two variables in `env/migrations/.env`:

| Variable         | What it sets                                                 |
| ---------------- | ------------------------------------------------------------ |
| `ADMIN_EMAIL`    | the administrator's email; lowercased, checked like at login |
| `ADMIN_PASSWORD` | the password, 12 to 256 characters                           |

`AUTH_ARGON2_*` in this file must match `env/apps/staff-app/.env`. The administrator can log in with other values too: the parameters are stored in the hash itself. But then their password is protected more weakly or more strongly than everyone else's, and checking it takes a different time than checking an unknown email, so the [same login answer](#login-doesnt-reveal-whether-a-user-exists) no longer hides that this staff user exists.

With Compose, the script runs in a one-off container of the `migrations` service: it already has the code, this env file and access to the database, and `--rm` removes the container once the script is done:

```bash
docker compose --env-file env/compose/.env run --rm migrations \
  node ./scripts/node/admin-create.ts
```

Without Compose, use the same migrations image:

```bash
docker run --rm \
  --volume "$PWD/env/migrations/.env:/app/env/migrations/.env:ro" \
  acme-migrations \
  node ./scripts/node/admin-create.ts
```

If it worked, the script prints `Created admin <email>`; if not, it prints `Admin creation failed: <reason>` and exits with code 1. Then remove `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the file: the administrator's password shouldn't sit on disk. To check, log in to `staff-app` (`POST /api/auth/login`) with that email and password. The administrator creates the other staff users and [roles](#staff-permissions) through `/api/access`.

The `staff-app` suite runs the script as a separate process on the e2e database, in `apps/staff-app/test/scripts/admin-create/admin-create.e2e.ts`: a new administrator logs in and gets `access:manage`, another email gets the same `admin` role, the script creates the role when there is none, and a taken email or a password under 12 characters changes nothing.

---

---

### Stopping an app

**[:arrow_up: Run in production](#run-in-production)**

[`AppBootstrap`](#http-at-startup) turns on `enableShutdownHooks()`, and on `SIGTERM`, `SIGINT` and the other termination signals the app shuts down in order. In the image, `node` runs through `exec`, so the signal from `docker stop` or the orchestrator reaches it directly:

```dockerfile
# Dockerfile
# ...
CMD ["sh", "-c", "exec node --env-file-if-exists=env/apps/$APP_NAME/.env dist/main.js"]
```

Nest itself sets the order, not the template's code: on a signal it goes through the lifecycle phases one after another, and each phase closes its own part:

1. **The `onModuleDestroy` phase.** Queue processors stop taking new jobs and wait for the ones already running to finish. The BullMQ module for Nest does this. Only `processor-app` has processors.
2. **The HTTP server.** Nest stops accepting new connections and waits for the requests already in progress to get their responses.
3. **The `onApplicationShutdown` phase.** The BullMQ and TypeORM modules for Nest close the queues and the MySQL connection. The template's code closes the Redis connections of the cache (`CacheStoreAdapter`) and [throttling](#throttling) (`ThrottleRedisStorage`), and `TracerSetupModule` stops the tracer, which sends the [spans](#traces) it has buffered.
4. **Exit.** Outside a container the process exits with the same signal: exit code 143 for `SIGTERM`. In the image `node` runs as PID 1, and PID 1 ignores a signal it has no handler for, so after `docker stop` the container exits with code 0.

Jobs and requests still in progress get to finish while the database, Redis and the tracer are open: only the last phase closes them. So if you add a resource of your own with a connection, close it in `onApplicationShutdown`, the way `CacheStoreAdapter` in `libs/cache` does:

```ts
// libs/cache/src/infrastructure/store/cache-store.adapter.ts
import type { OnApplicationShutdown } from '@nestjs/common';

import type { ICacheStorePort } from '../../outbound';

export class CacheStoreAdapter implements ICacheStorePort, OnApplicationShutdown {
  /*...*/
  public async onApplicationShutdown(): Promise<void> {
    this.shutdown ??= this.closeConnection();

    await this.shutdown;
  }

  private async closeConnection(): Promise<void> {
    if (this.redis.status === 'end') {
      return;
    }

    if (this.redis.status === 'ready') {
      await this.redis.quit();

      return;
    }

    this.redis.disconnect();
  }
}
```

The shutdown has no timeout of its own: a long request or job holds it up. The environment limits it: `docker stop` waits 10 seconds and then kills the process with `SIGKILL`, and an orchestrator has its own deadline.

If the process is killed in the middle of work, the outcome depends on the moment:

- **A job.** BullMQ holds a lock on a running job and renews it while the processor is alive. When the lock expires without renewal (after 30 seconds by default, the template doesn't change these settings), the job goes back to the queue and runs again on any copy; a job that stalls like this a second time goes to the [failed ones](#when-a-job-fails). Running it again is safe: the ledger doesn't write an entry with the same [operation key](#ledger-entries) twice, and the stock check only archives products that are still active.
- **A request.** A transaction without a commit rolls back in MySQL. If the request had an [idempotency key](#idempotency), the key stays `in_flight`, and retries get 409 until the [purge](#stuck-and-old-keys) removes it.
- **Between the commit and the queue.** Jobs go into the queue after the commit, and the database keeps no record that they still have to be added. If the process dies in this window, the write stays, but its jobs are lost without an error in the log. A retry with the same idempotency key gets the stored response and adds no jobs. A lost stock check is made up for by the [scheduled archiving](#scheduled-jobs) of sold-out products, while nothing restores a lost ledger entry.

---

---

### Several copies

**[:arrow_up: Run in production](#run-in-production)**

Any of the three apps can run in several copies: the shared state lives in MySQL and Redis, not in the process.

| What | Across copies |
| --- | --- |
| [throttling](#throttling) | shared: the counters are in Redis, separate for each app |
| [catalog cache](#caching) | shared, in Redis |
| [idempotency keys](#idempotency) | shared, in MySQL |
| [row locks](#row-locks) and [row version](#row-version) | work across copies: MySQL holds them |
| [queue jobs](#how-a-job-runs) | each job is taken by one copy of `processor-app` |
| key purge and sold-out archiving | one [schedule](#scheduled-jobs) each, each run is done by one copy |
| merging identical cache requests | within a copy only: two copies each go to the database once ([Cache on a request](#cache-on-a-request)) |
| limit on concurrent argon2 hashes | each copy has its own: `AUTH_ARGON2_MAX_CONCURRENCY` is counted in the process |

Each copy of `processor-app` runs the jobs of a queue one at a time. That's BullMQ's default concurrency, and the template doesn't change it. More copies mean more jobs at once. The order jobs run in isn't guaranteed then, and ledger entries may land out of the order the events happened in: the event time is in `occurred_at`, and the write time is in `recorded_at`.

All copies and all apps of one environment must share one [`QUEUE_PREFIX`](#queue-settings).

---

---

### Orchestrator probes

**[:arrow_up: Run in production](#run-in-production)**

| Probe | Route | What a failure means |
| --- | --- | --- |
| liveness | `GET /api/health` | the process is stuck and needs a restart |
| readiness | `GET /api/health/ready` | MySQL or Redis didn't answer within a second: don't send traffic to this copy yet, but don't restart it either |

A readiness failure means this copy can't serve a request right now: MySQL or Redis didn't answer it within a second. The process itself is fine, a dependency broke, so a restart won't help: a new process would connect to the same unreachable database. The orchestrator only takes the copy out of load balancing and keeps polling the probe. The connections to MySQL and Redis recover on their own, and as soon as the probe answers 200 again, traffic comes back to the copy. A liveness failure means something else: the process doesn't answer even a route that doesn't need the database, so it's stuck, and the only thing left is to restart it.

[Liveness](#health) doesn't touch the database, so a MySQL outage won't restart every copy in a row. Both probes are [throttled](#throttling) too: `THROTTLE_LIMIT` requests per `THROTTLE_TTL_MS` from one IP (300 a minute in the examples). If probes come from the same address as other traffic, they share one counter with it.

---

---

### Rolling out a new version

**[:arrow_up: Run in production](#run-in-production)**

1. Build the app and migrations images of the new version.
2. Run the migrations with the new version's migrations image and wait for code 0.
3. Replace the app copies.

With Compose, the same `docker compose --env-file env/compose/.env up --build --detach` does all of it: it rebuilds the images, runs `migrations` again and recreates the apps after it.

Migrations go first because the new code expects the new schema: the `staff-app` e2e suite checks that the schema after migrations matches the entities. While copies are being replaced, the old ones already work with the new schema, so a migration must not break the previous version of the code: for example, a column the old code still reads is dropped in a later release.

A migration can change several tables, and MySQL commits every `ALTER TABLE` at once. If one fails halfway, the tables before it stay changed, and the migration isn't marked as applied: before running it again, check what has already changed. On large tables an `ALTER TABLE` takes time, so run such a migration in a quiet period.

The last migration is rolled back by its `down` with the same migrations image:

```bash
docker run --rm \
  --volume "$PWD/env/migrations/.env:/app/env/migrations/.env:ro" \
  acme-migrations \
  node ./node_modules/typeorm/cli.js \
    -d ./migrations/config/data-source.ts migration:revert
```

---

---

---

## Reference domain

**[:arrow_up: Contents](#contents)**

Every mechanism of the template is shown on a small shop. Staff run the catalog and the warehouse, customers place orders, and the background app writes the ledger and pulls sold-out products from sale. The domain is small, but it has everything that puts the mechanisms to work: two orders compete for the last unit of a product, and only one of them should get it; a client app retries a request after the network drops; work goes to background jobs; one app reads the cache while others invalidate it.

1. [Domain entities](#domain-entities)
2. [Who writes what](#who-writes-what)
3. [Contexts](#contexts)
4. [Product lifecycle](#product-lifecycle)
5. [Customer order](#customer-order)
6. [Restocking](#restocking)
7. [Ledger entries](#ledger-entries)
8. [Notes and tags](#notes-and-tags)
9. [Where the domain lives in the code](#where-the-domain-lives-in-the-code)
10. [How to walk through the domain by hand](#how-to-walk-through-the-domain-by-hand)

---

---

### Domain entities

**[:arrow_up: Reference domain](#reference-domain)**

The shop tables live in `core/entities`: several apps use them. A solid line in the diagram is a foreign key, a dashed one is a reference by the `subject_type` and `subject_id` pair with no foreign key.

```mermaid
erDiagram
    customer ||--o{ order : "places"
    order ||--|{ order_product : "row per unit"
    product ||--o{ order_product : "in orders"
    product ||--o{ product_stock : "movements"
    order_product ||--o| product_stock : "subtraction"
    customer ||..o{ ledger_entry : "subject"
    order ||..o{ ledger_entry : "subject"
    product ||..o{ ledger_entry : "subject"
```

- `product`: products. Each has a unique `sku`, a name, the status `draft`, `active` or `archived`, and the [row version](#row-version). Customers see and order only `active` ones.
- `product_stock`: stock movements. Each row is `+n` for a restock or `-1` per unit in an order. Stock on hand isn't stored anywhere, it's the [sum of the product's movements](#row-locks).
- `customer`: customers with email, password hash and the status `active` or `disabled`.
- `order`: customer orders; `order_product` rows are what's in them, one row per ordered unit. A row has no quantity: two units of a product are two `order_product` rows. Each of them has exactly one `-1` movement in `product_stock`, which a unique index on `order_product_id` keeps that way.
- `ledger_entry`: the [ledger](#ledger-entries) of what was done to a product, an order or a customer. There's no foreign key to the subject or to the user who did it, so one table covers objects and users of any type.
- `idempotency_key`: [idempotency keys](#idempotency) of orders and restocks. It isn't tied to the shop rows, so it's not in the diagram.

Tables only `staff-app` needs live in `apps/staff-app/src/common/entities`:

```mermaid
erDiagram
    staff_user ||--o{ staff_user_roles : "roles"
    staff_role ||--o{ staff_user_roles : "held by"
    staff_role ||--o{ staff_role_permissions : "permission codes"
    staff_user ||--o{ note : "author"
    staff_user ||--o{ note_revision : "editor"
    note ||--o{ note_revision : "edits"
    tag ||--o{ tag_subject : "attached to"
```

- `staff_user`, `staff_role`, `staff_user_roles` and `staff_role_permissions`: staff, roles and the roles' [permission codes](#staff-permissions).
- `note`: staff notes about any object, also through `subject_type` and `subject_id`; `note_revision`: the history of their updates. The note's author (`author_id`) and the revision's editor (`editor_id`) are staff users with a foreign key, so a staff user who wrote notes can't be deleted.
- `tag`: tags; `tag_subject`: which product or order a tag is attached to.

Each app [lists only its own tables](#where-things-live): `customer-app` doesn't know about the ledger and the staff tables, `processor-app` doesn't know about the staff tables.

---

---

### Who writes what

**[:arrow_up: Reference domain](#reference-domain)**

| Table | `staff-app` | `customer-app` | `processor-app` |
| --- | --- | --- | --- |
| `product` | creates, updates, publishes, archives | reads active ones | archives sold-out ones |
| `product_stock` | restock, `+n` | order, `-1` per unit | sums stock |
| `order`, `order_product` | reads all orders | creates and reads its own | no access |
| `customer` | no access | registration and login | no access |
| `ledger_entry` | reads | no access | writes |
| `idempotency_key` | restock keys | order keys | purges old and stuck ones |
| staff tables, notes, tags | everything | no access | no access |

Only `processor-app` writes the ledger: `staff-app` and `customer-app` put an entry [into a queue](#queues), and it inserts the entry into the table.

Behind that split is one rule: a table is changed by one module, through one [aggregate](#domain-model), whoever asks for it. The other modules only read it. If several apps change the object, its module is in `core/modules`, if one app does, it's in that app:

| Table | Aggregate | Module |
| --- | --- | --- |
| `product` | `ProductAggregate` | `core/modules/src/product` |
| `product_stock` | `ProductStockAggregate` | `core/modules/src/product-stock` |
| `idempotency_key` | `IdempotencyKeyAggregate` | `core/modules/src/idempotency` |
| `order`, `order_product` | `OrderAggregate` | `customer-app`: `features/order` |
| `customer` | `CustomerAggregate` | `customer-app`: `features/auth` |
| `staff_user`, `staff_user_roles` | `UserAggregate` | `staff-app`: `features/access/modules/user` |
| `staff_role`, `staff_role_permissions` | `RoleAggregate` | `staff-app`: `features/access/modules/role` |
| `note`, `note_revision` | `NoteAggregate` | `staff-app`: `features/tools/modules/note` |
| `tag` | `TagAggregate` | `staff-app`: `features/tools/modules/tag` |
| `tag_subject` | `TagSubjectAggregate` | `staff-app`: `common/modules/tag` |
| `ledger_entry` | `LedgerEntryAggregate` | `processor-app`: `processors/ledger-append` |

The only writer outside this table is `scripts/node/admin-create.ts`: it creates the [first administrator](#first-administrator) when there's no app to ask yet.

---

---

### Contexts

**[:arrow_up: Reference domain](#reference-domain)**

The shop is made of contexts: groups of modules that speak one language and may look into each other's tables. A context is neither a folder nor a process: Catalog is a core module and two features in different apps.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 180
    wrappingWidth: 180
---
flowchart LR
    SALES["Sales<br/>order, order_product"] -- "what's on sale" --> CAT["Catalog<br/>product"]
    SALES -- "subtract" --> STOCK["Stock<br/>product_stock"]
    CAT -- "is it in stock" --> STOCK
    STOCK -. "what was subtracted" .-> CAT
    CAT & SALES -- "tags" --> TAGS["Tags<br/>tag, tag_subject"]
    SALES & STOCK -- "key" --> SUP["Technical support<br/>idempotency_key"]
    CUST["Customers<br/>customer"] -- "entry" --> LED["Ledger<br/>ledger_entry"]
    CAT & SALES & STOCK -- "entry" --> LED
    ACC["Staff access<br/>staff_user, staff_role"]
    NOTES["Notes<br/>note, note_revision"]
```

A solid arrow is a call through a [port](#how-modules-call-each-other). The dotted one is a message: Stock puts what was subtracted into the `acme:queue:product-stock-post-subtract` [queue](#queues) and doesn't know who listens. `processor-app` listens and asks Catalog to archive what ran out.

| Context | Modules |
| --- | --- |
| Catalog | the `product` core module, `catalog/product` in `staff-app`, `catalog` in `customer-app`, the `product-stock-post-subtract` and `product-sold-out-archive` processors |
| Stock | the `product-stock` core module, `warehouse/product-stock` in `staff-app` |
| Sales | `order` in `customer-app`, `sales/order` in `staff-app` |
| Customers | `auth` and `global/auth` in `customer-app` |
| Staff access | the `access` group, `auth`, `global/auth` and the `auth` common module in `staff-app` |
| Notes | `tools/note` in `staff-app` |
| Tags | `tools/tag` and the `tag` common module in `staff-app` |
| Ledger | the `ledger` core module, the `ledger-append` processor, `ledger` in `staff-app` |
| Technical support | the `idempotency` core module, the `idempotency-purge` processor, `queue` in `staff-app` |

- **Inside a context** a module may read and lock a table another module writes, and refuse because of what it read: `access/user` reads the roles it assigns.
- **Between contexts** a table is read only to show something or to see that a row exists, and there are three such pairs: Catalog reads `product_stock`, Stock and Sales read `product`. A refusal that depends on another context is asked for through its port: an order asks Catalog what's on sale.
- **A lock in another context** is taken in one place: Stock locks the `product` row, because it's there even when the product has no movements yet.

A word means the same thing in every context:

| Word           | What it means                                                                  |
| -------------- | ------------------------------------------------------------------------------ |
| subject        | what a ledger entry, a tag or a note is about: a type and an id                |
| actor          | who did what the ledger entry says: a staff user, a customer or the app itself |
| identity       | the user behind a token: who they are and, for staff, what they may do         |
| stock, on hand | how many units of a product there are, the sum of its movements                |
| add, subtract  | the two ways to change the stock: a restock and an order                       |
| on sale        | a product customers see and can order: its status is `active`                  |

---

---

### Product lifecycle

**[:arrow_up: Reference domain](#reference-domain)**

```mermaid
stateDiagram-v2
    [*] --> draft: create
    draft --> active: publish, stock > 0
    draft --> archived: archive
    active --> archived: archive or stock ≤ 0
    archived --> active: publish, stock > 0
```

A staff user creates a product: `POST /api/catalog/products` with a `sku` and a name. A new product is a `draft`, and customers don't see it. If the `sku` is already taken, you get 409.

- **Publishing** `POST /api/catalog/products/:productId/publish` makes the product `active`, and it shows up in the customer catalog. You can publish an archived product too, and it becomes active again. An already active product stays as it is: no new version, no ledger entry and no cache invalidation. A draft or an archived product with zero or less in stock isn't published: you get 409 `PRODUCT_OUT_OF_STOCK` and nothing changes. [Restock](#restocking) it first.
- **Updating** `PATCH /api/catalog/products/:productId` changes the name in any status.
- **Archiving** `POST /api/catalog/products/:productId/archive` takes the product off sale. An archived product stays as it is, and the answer is 200. The same product [core module](#terms) archives it from `processor-app` when the stock is zero or less: right after the [order](#customer-order) that took the last unit, and [on a schedule](#scheduled-jobs) every 5 minutes.

Every status or name change bumps the row version. Updating, publishing and archiving accept [`If-Match`](#row-version) with the version, and if someone has already changed the product, you get 412. After a change the customer catalog [cache is invalidated](#invalidation-after-a-write), while creating doesn't touch the cache: a draft isn't in the catalog. Creating, publishing and archiving write `product-created`, `product-published` and `product-archived` to the [ledger](#ledger-entries), updating doesn't.

---

---

### Customer order

**[:arrow_up: Reference domain](#reference-domain)**

A customer sends `POST /api/orders` to `customer-app` with an `Idempotency-Key` header and a `productIds` list, one id per unit: `["100", "100"]` is two units of product 100.

```mermaid
sequenceDiagram
    participant C as Client app
    participant A as customer-app
    participant DB as MySQL
    participant Q as Redis, queues
    C->>A: POST /api/orders, Idempotency-Key
    A->>DB: INSERT idempotency_key, in_flight, own commit
    alt key already there
        A-->>C: stored response, 409 or 422
    end
    A->>DB: BEGIN
    A->>DB: FOR UPDATE on product rows, what's on sale
    A->>DB: INSERT order, order_product
    A->>DB: the same rows FOR UPDATE, stock on hand
    A->>DB: INSERT product_stock, -1 per unit
    A->>DB: UPDATE idempotency_key, completed and response
    A->>DB: COMMIT
    A->>Q: product-stock-post-subtract, order products
    A->>Q: ledger-append, order-placed
    A-->>C: 201, order
```

1. **Key.** The idempotency [core module](#terms) claims the [idempotency key](#how-a-request-with-a-key-goes) with a separate insert and its own commit. If the key was already there, it answers right away with the stored response, 409 or 422 ([What retries get back](#what-retries-get-back)).
2. **Locks.** Inside a transaction, the product core module takes [`FOR UPDATE`](#row-locks) on the rows of the order's products in ascending id order and answers which of them are on sale. A second order with any of these products waits here.
3. **Order.** Every product must be active, otherwise 422 `ORDER_PRODUCT_NOT_FOUND` with every missing id in `details.missingProductIds`: to a customer, drafts and archived products don't exist. An empty list gives 400. Then the order and an `order_product` row per unit are inserted.
4. **Stock.** The stock core module takes the same rows and sums their stock. There must be enough units of each product, otherwise 409 `ORDER_STOCK_INSUFFICIENT` with how many were asked for and how many there are. A `-1` movement is inserted per `order_product` row, the response is stored for the key, and it all commits together.
5. **After the commit.** Two [hooks](#after-commit-hooks) run in turn: the stock core module puts the order's products [into the `acme:queue:product-stock-post-subtract` queue](#how-a-job-gets-into-a-queue), then the [case](#terms) puts an `order-placed` entry into `acme:queue:ledger-append`. The client app gets 201 with the order.

If anything goes wrong in steps 2–4, the whole transaction rolls back and the key is released: the same request with the same key can be sent again.

Then `processor-app` [runs the jobs](#how-a-job-runs):

```mermaid
sequenceDiagram
    participant Q as Redis, queues
    participant P as processor-app
    participant DB as MySQL
    participant K as Redis, cache
    Q->>P: ledger-append, order-placed
    P->>DB: INSERT ledger_entry, unless the operation key exists
    Q->>P: product-stock-post-subtract, order products
    P->>DB: SELECT the order's active products with stock ≤ 0
    loop each of them
        P->>DB: BEGIN, FOR UPDATE on the product row, stock on hand
        P->>DB: UPDATE product, archived, if still active and stock ≤ 0
        P->>DB: COMMIT
        P->>K: invalidate the catalog cache
        P->>Q: ledger-append, product-archived
    end
```

- The ledger entry goes into `ledger_entry` unless an entry with that [operation key](#ledger-entries) is already there.
- The stock check goes through the product core module. It finds the order's products that are active but have zero or less on hand, and handles them one by one, each in its own transaction: it locks the product row, sums the stock again and archives the product. After each commit, the catalog cache is invalidated and `product-archived` goes to the ledger. That way the last product sold drops out of the catalog by itself, with no staff involved.

The jobs are added after the commit, so if `customer-app` dies between the commit and the queue, the order stays but its jobs don't: there's no `order-placed` in the ledger and no stock check, and a retry with the same key returns the stored order and adds nothing. The sold-out products of such an order are archived by the [scheduled job](#scheduled-jobs), and the ledger entry stays lost.

---

---

### Restocking

**[:arrow_up: Reference domain](#reference-domain)**

`POST /api/warehouse/product-stocks/:productId/add` in `staff-app` with `quantity` and `Idempotency-Key` works like an order, just with one product:

1. The key is claimed in the staff user's scope, `staff:<id>`; retries get the same answers as for an order.
2. Inside a transaction, it takes `FOR UPDATE` on the product row and writes the `+quantity` movement and the response for the key.
3. After the commit, `product-restocked` goes to the ledger, and the client app gets 200 with `{ productId, onHand }`, where `onHand` is the new stock on hand.

`quantity` is an integer from 1 to 100,000, otherwise 400; an unknown product gives 404. A restock doesn't change the product status: you can restock a draft or an archived product, and an archived one stays archived: only publishing puts it back on sale, and it needs [stock](#product-lifecycle). The catalog cache isn't invalidated: the customer catalog has no stock, just the id, `sku` and name. `GET /api/warehouse/product-stocks/:productId` with the same `product:restock` answers the same `{ productId, onHand }` without a lock: `onHand` is the sum of the product's movements, `0` for a product without any, and an unknown product gives 404.

---

---

### Ledger entries

**[:arrow_up: Reference domain](#reference-domain)**

The ledger answers "what happened to an object, when, and who did it". An entry holds the action, the subject (type and id), the user who did it (`actorType` and `actorId`), the action data in `payload`, the time and the [`correlationId`](#correlation-id) of the request that caused it. Staff read the ledger through `GET /api/ledger/entries` in `staff-app`, filtered by subject and `correlationId`. The subject type is `customer`, `order` or `product`, the subject id is 1 to 64 characters and is accepted only together with the type, and `correlationId` is a UUID; anything else is 400 `VALIDATION_FAILED`.

| Action | From | Operation key |
| --- | --- | --- |
| `customer-registered` | customer registration, `customer-app` | `customer-registered:<id>` |
| `order-placed` | order, `customer-app` | `order-placed:<id>` |
| `product-created` | product creation, `staff-app` | `product-created:<id>` |
| `product-published` | product publishing, `staff-app` | `product-published:<id>:<version>` |
| `product-archived` | archiving: by staff in `staff-app`, by stock after an order or on a schedule in `processor-app` | `product-archived:<id>:<version>` |
| `product-restocked` | restock, `staff-app` | `product-restocked:<movement id>` |

The operation key is unique, so an event won't get into the ledger twice even if its job [runs again](#how-a-job-gets-into-a-queue). Publishing and archiving have the product version in the key: a product can be archived and published again, and each such transition is a separate entry.

`actorType` is `staff-user` for a staff user, `customer` for a customer and `system` for the app itself. The type sits next to the id because staff users and customers live in different tables and their ids can match. When `processor-app` archives a product that ran out after an order, the user in the entry is the customer whose order started the stock check: the job carries them along with the products. When the [schedule](#scheduled-jobs) archives it, there's no user behind the entry: `actorType` is `system` and `actorId` is `null`.

Name updates, notes, tags and anything done to staff and roles don't go to the ledger.

---

---

### Notes and tags

**[:arrow_up: Reference domain](#reference-domain)**

Staff tools in `staff-app`, shared across different objects:

- **Notes**, `tools/notes`. A staff user writes a note about any object: they set the object's type and id themselves, for example `product` and `101`. A note can be updated, marked resolved and deleted, and each of these takes `If-Match`. The title and the text are trimmed, and their limits of 100 and 4,000 count characters, so an emoji counts as one. Resolving a resolved note gives 200 and changes nothing, but updating it gives 409 `NOTE_RESOLVED`. The list can be filtered by object type alone or by type and id together. Every update that changes something saves a revision with the title and text before and after, who made it and the [`correlationId`](#correlation-id). `GET /api/tools/notes/:noteId/revisions` returns the history. A deleted note disappears from responses, but its row stays in the table with `deleted_at`.
- **Tags**, `tools/tags`. A tag list you attach to a product (`PUT /api/catalog/products/:productId/tags`) and to an order (`PUT /api/sales/orders/:orderId/tags`); an object's tag list is replaced as a whole. `GET /api/tools/tags/:tagId` reads one tag. The product list can be filtered by tag.

---

---

### Where the domain lives in the code

**[:arrow_up: Reference domain](#reference-domain)**

| Scenario | Feature | Core modules | `processor-app` processors |
| --- | --- | --- | --- |
| Order | `customer-app`: `features/order` | `idempotency`, `product` (what's on sale), `product-stock`, `ledger` | `acme:queue:ledger-append`, `acme:queue:product-stock-post-subtract` |
| Product | `staff-app`: `features/catalog/modules/product` | `product`, `product-stock`, `ledger` | `acme:queue:ledger-append` |
| Restocking | `staff-app`: `features/warehouse/modules/product-stock` | `idempotency`, `product-stock`, `ledger` | `acme:queue:ledger-append` |
| Key purge | none | `idempotency` | `acme:queue:idempotency-purge` |
| Sold-out archiving on a schedule | none | `product`, `product-stock`, `ledger` | `acme:queue:product-sold-out-archive`, `acme:queue:ledger-append` |
| Notes and tags | `staff-app`: `features/tools/modules/{note,tag}`, the `tag` [common module](#terms) | none | none |

---

---

### How to walk through the domain by hand

**[:arrow_up: Reference domain](#reference-domain)**

Bring up the infrastructure, load the [seed](#test-data) and [start all three apps](#start). The requests come from the [`.http/` collections](#the-http-collections), and next to each step is the same with [curl](#requests-with-curl):

1. In the `customer-app` collection, send `order/place/two-units`: a customer orders two units of product 100. The response comes back with the [`x-correlation-id`](#correlation-id) header, the id of the request.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: domain-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100","100"]}'
   ```

2. Send the same request again: the same key gets the same response, and there's no second order.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: domain-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100","100"]}'
   ```

3. In the `staff-app` collection, open `ledger/get-many/one-correlation-id`, put the id from step 1 into `correlationId` and send it: the ledger shows `order-placed`, plus `product-archived` if the order took the last units.

   ```bash
   curl -s "$ACME_STAFF/ledger/entries?correlationId=<x-correlation-id from step 1>" \
     -H "Authorization: Bearer $ACME_VIEWER_TOKEN"
   ```

4. Take the `traceId` from the order's log line in `customer-app` and open the trace in Jaeger: inside you'll see `FOR UPDATE`, the inserts, `COMMIT` and the Redis commands that put the jobs into the queue. The work of `processor-app` isn't in this trace: a [trace](#traces) doesn't continue through a queue, so you find that work by the same `correlationId` in the `processor-app` logs.
5. Walk the product lifecycle with the `catalog/product/create`, `publish` and `archive` requests of the `staff-app` collection, and the customer catalog with `catalog/get-products` of the `customer-app` collection.

   ```bash
   ACME_PRODUCT_ID=$(curl -s -X POST "$ACME_STAFF/catalog/products" \
     -H "Authorization: Bearer $ACME_EDITOR_TOKEN" \
     -H 'Content-Type: application/json' \
     -d '{"sku":"README-0001","name":"Readme product"}' \
     | jq -r .id)

   curl -s -X POST "$ACME_STAFF/warehouse/product-stocks/$ACME_PRODUCT_ID/add" \
     -H "Authorization: Bearer $ACME_EDITOR_TOKEN" \
     -H 'Idempotency-Key: domain-restock-1' \
     -H 'Content-Type: application/json' \
     -d '{"quantity":1}'

   curl -s -X POST "$ACME_STAFF/catalog/products/$ACME_PRODUCT_ID/publish" \
     -H "Authorization: Bearer $ACME_EDITOR_TOKEN"

   curl -s "$ACME_CUSTOMER/catalog/products" -H "Authorization: Bearer $ACME_ANN_TOKEN"

   curl -s -X POST "$ACME_STAFF/catalog/products/$ACME_PRODUCT_ID/archive" \
     -H "Authorization: Bearer $ACME_EDITOR_TOKEN"
   ```

   A new product has no stock, so it's restocked before publishing: without that, publishing answers 409 `PRODUCT_OUT_OF_STOCK`.

**[:grey_question: Task index](#task-index)**

---

---

---

## Architecture

**[:arrow_up: Contents](#contents)**

The code is split into three areas, a module is split into layers, and the lint checks who may import whom. That way you can read and change a module without keeping the whole repository in your head.

1. [Terms](#terms)
2. [Apps](#apps)
3. [Areas](#areas)
4. [Where code lives](#where-code-lives)
5. [What's inside an app](#whats-inside-an-app)
6. [Module layers](#module-layers)
7. [How a module is wired](#how-a-module-is-wired)
8. [Domain model](#domain-model)
9. [How modules call each other](#how-modules-call-each-other)
10. [Product feature walkthrough](#product-feature-walkthrough)
11. [Shared libs](#shared-libs)
12. [Names](#names)
13. [Architecture lint](#architecture-lint)
14. [Structure specs](#structure-specs)
15. [How to add a feature](#how-to-add-a-feature)
16. [How to check the architecture](#how-to-check-the-architecture)

---

---

### Terms

**[:arrow_up: Architecture](#architecture)**

| Term | What it is | More |
| --- | --- | --- |
| app | `staff-app`, `customer-app` or `processor-app`: a separate process with its own port, built from `apps/<app>` | [Apps](#apps) |
| feature | an app module with its own routes, `apps/<app>/src/features/<feature>` | [What's inside an app](#whats-inside-an-app) |
| group | in `staff-app`, a folder that wires features from `modules/` and holds no code of its own; its name is the first route segment | [What's inside an app](#whats-inside-an-app) |
| processor | a `processor-app` module that runs the jobs of a queue or a schedule | [Queues](#queues) |
| common module | code several modules of one app need, `apps/<app>/src/common/modules` | [Where code lives](#where-code-lives) |
| core module | code several apps need, `core/modules` | [Where code lives](#where-code-lives) |
| lib | tech with no business logic, `libs` | [Shared libs](#shared-libs) |
| layer | a module folder with one role: `domain`, `outbound`, `application`, `infrastructure`, `presentation`, `shell` | [Module layers](#module-layers) |
| case | one scenario, one class with `execute` in `application/cases` | [Module layers](#module-layers) |
| context | a group of modules with one language, like Catalog or Stock | [Contexts](#contexts) |
| aggregate | a domain class with the rules of one object, one for all its scenarios | [Domain model](#domain-model) |
| port | an interface for what a module needs from outside, and its token, in `outbound` | [How modules call each other](#how-modules-call-each-other) |
| adapter | a port implementation in `infrastructure` | [How modules call each other](#how-modules-call-each-other) |
| helper | a class with static methods only, with no state and no dependencies of its own | [Shared libs](#shared-libs) |
| contract | the ports and types of core modules and libs in `contracts`: their callers depend on them | [Areas](#areas) |
| facade | the entry point of a common module, a core module or a lib, under a port token from a contract | [Module layers](#module-layers) |
| repository | table access, `infrastructure/persistence/repositories`: one for writes and one for reads per module | [Database on a request](#database-on-a-request) |
| persistence host | `<Module>PersistenceHost`: hands a module's repositories the TypeORM tables, in a transaction or outside one | [Database on a request](#database-on-a-request) |
| entity | a TypeORM class for one table, `core/entities` or `apps/staff-app/src/common/entities`; not to be confused with a domain model | [Where things live](#where-things-live) |
| value object | a value with no id, like `EmailValue` from `core/domain` | [Domain model](#domain-model) |

---

---

### Apps

**[:arrow_up: Architecture](#architecture)**

| App | Port | What it does |
| --- | --- | --- |
| `staff-app` | 3000 | the staff API: users, roles and permissions, the product catalog, orders, the warehouse, the ledger, queues, notes and tags |
| `customer-app` | 3001 | the customer API: registration and login, the catalog, your own orders |
| `processor-app` | 3002 | background work: writes the ledger, archives products that ran out, purges idempotency keys; exposes only health |

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart LR
    S["staff-app<br/>:3000"] -- adds jobs --> Q[("Redis<br/>queues")]
    C["customer-app<br/>:3001"] -- adds jobs --> Q
    Q -- runs --> P["processor-app<br/>:3002"]
    S & C & P --> DB[("MySQL")]
    S & C & P --> R[("Redis<br/>cache and limits")]
```

All three work with one MySQL and one Redis, and they talk to each other only through [queues](#queues): `staff-app` and `customer-app` add jobs, and `processor-app` runs them. They're built from one repository but run and scale separately.

---

---

### Areas

**[:arrow_up: Architecture](#architecture)**

| Area | What's there | Import alias |
| --- | --- | --- |
| `apps` | three apps, each with its own features or processors | `@acme-staff/*`, `@acme-customer/*`, `@acme-processor/*` |
| `core` | what two or more apps need: modules, entities, contracts | `@acme-core/*` |
| `libs` | tech with no business logic: HTTP, cache, queues, auth, logs | `@acme-libs/*` |

An arrow shows who may import whom:

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    A["apps<br/>three apps"] --> CO["core<br/>shared modules,<br/>entities, contracts"]
    A --> L["libs<br/>tech with no business logic"]
    CO --> L
```

There are no arrows back: `core` doesn't know about the apps, and `libs` knows about neither the apps nor `core`. The apps don't import each other either.

Inside `core`:

- `modules`: core modules: the ledger, idempotency, products, stock;
- `contracts`: their ports and commands, which the apps use to reach them, the queue job types and the keys of a shared cache;
- `entities`: TypeORM entities of the tables several apps use;
- `queues`: the definitions of the shared queues;
- `domain`: the shared vocabulary of the shop, a folder per topic: enums and value objects, like `ProductStatusEnum` in `product` and `EmailValue` in `account`.

---

---

### Where code lives

**[:arrow_up: Architecture](#architecture)**

Code lives as close as it can to whoever calls it:

| A method is needed by  | Where it lives                                              |
| ---------------------- | ----------------------------------------------------------- |
| one module             | in that module                                              |
| two modules of one app | in the app's common module, `apps/<app>/src/common/modules` |
| two apps               | in a core module, `core/modules`                            |

What counts is the callers of each method, not of the whole module. Only `processor-app` writes ledger entries, so that code lives in its processor, while the core ledger module holds only the enqueue that all three apps call. When a method gets a second caller, it moves up a level; until then, it stays next to its case and its tests.

The rules for changing one object live in one module, whoever calls them: the whole product lifecycle is in the `product` core module, because `staff-app` publishes and archives products and `processor-app` archives them too. The keys of `idempotency` are purged by the same core module that claims them, even though only `processor-app` asks for it. A module that only reads a shared table takes just the columns it needs. What's shared is tables, the `core/domain` vocabulary and the `libs/kernel` enums.

---

---

### What's inside an app

**[:arrow_up: Architecture](#architecture)**

| Folder | What's there |
| --- | --- |
| `app` | `AppModule` and the app setup (`setup/config`) |
| `features` | `staff-app` and `customer-app` only: features, each with its own routes. In `staff-app` features are grouped (`access`, `catalog`, `tools`…) |
| `processors` | `processor-app` only: queue and schedule handlers |
| `global` | global modules, like `global/auth`, which the auth guards use to find the user |
| `common` | `staff-app` only: common modules (`auth`, `tag`) and the entities only it needs |
| `contracts` | `staff-app` only: the ports and types of the common modules, and the permission codes |

A feature group is a folder with a Nest module that mounts the features in `modules/` and holds no code of its own. The first route segment is the group name: `access/roles`, `catalog/products`. A feature inside a group is built just like a top-level one.

---

---

### Module layers

**[:arrow_up: Architecture](#architecture)**

Features, processors, global, common and core modules are all built from the same layers:

| Layer | What's there |
| --- | --- |
| `domain` | the module's aggregates, rules and exceptions, with no Nest and no database |
| `outbound` | ports (interfaces for what the module needs from outside), their tokens and the command, query and response types |
| `application` | cases: one scenario, one class with `execute`. It calls the domain and the ports |
| `infrastructure` | port implementations: `persistence` (TypeORM repositories), `core-adapters`, `common-adapters`, `lib-adapters`, `queue`, `cache`, `config` |
| `presentation` | what the module is called through: a feature's controller with its DTOs and error filter, a processor with its settings, a common or core module's facade |
| `queues` | the processor's own queue, when no other app uses it: its definition and the job type. Processors only |
| `shell` | the Nest module that [wires it all together](#how-a-module-is-wired). Nothing else is here |

Who imports whom inside a feature is set by the [architecture lint](#architecture-lint):

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    MOD["shell: module"] --> CTRL["presentation: controller"]
    MOD --> AP["application"]
    MOD --> IN["infrastructure"]
    CTRL --> AP
    CTRL --> PR["presentation: DTOs, filter"]
    CTRL --> DO["domain"]
    PR --> DO
    AP --> DO
    AP --> OU["outbound"]
    IN --> OU
    IN --> DO
    OU --> DO
```

Dependencies point inward: `application` knows `domain` and `outbound` but not what implements a port; `outbound` describes the ports in the module's own types and may take them from `domain`; `infrastructure` implements those ports and builds aggregates from rows, so it knows `domain` too, but not the cases; `domain` depends on nothing inside the module; `shell` puts it all together. A layer a module doesn't need just isn't there: the core ledger is one queue adapter, with no `domain` and no `application`, and the `product-stock-post-subtract` processor is one class in `presentation` that calls a core module.

When there's nothing to translate, a case takes a core module's port as is: `OrderPlaceCase` takes `IDEMPOTENCY_CORE_PORT` and `PRODUCT_CORE_PORT`. Otherwise the module declares its own port in `outbound`, in its own types, and an adapter in `infrastructure` translates it into a call to that outside API and back. For example, `AuthIdentityCommonAdapter` in the `auth` feature of `staff-app` calls `AUTH_COMMON_PORT.findIdentity` and builds its own `IAuthIdentityView` from the response:

```ts
// apps/staff-app/src/features/auth/infrastructure/common-adapters/auth-identity-common.adapter.ts
import { Inject } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';
import type { Nullable } from '@acme-libs/toolkit';

import type {
  IAuthIdentityFindIdentityCommand,
  IAuthIdentityPort,
  IAuthIdentityView,
} from '../../outbound';

export class AuthIdentityCommonAdapter implements IAuthIdentityPort {
  /*...*/
  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly auth: IAuthCommonPort,
  ) {}

  public async findIdentity(
    command: IAuthIdentityFindIdentityCommand,
  ): Promise<Nullable<IAuthIdentityView>> {
    const { userId } = command;
    const identity = await this.auth.findIdentity({ userId });

    return identity && { id: identity.id, email: identity.email, roles: identity.roles };
  }
}
```

If the contract of a shared module from `libs`, `core` or `common` breaks, or a dependency's API changes after an upgrade (say, TypeORM in the `persistence` repositories), the errors don't spread past the infrastructure layer: `application` and `domain` never see them, and you only fix the adapter or repository. The exception is a core port a case takes as is: there you fix the case too.

A module exposes only the Nest module from its `index.ts`. Common and core modules also expose the port described in `contracts`: behind its token stands a facade, or, in the ledger, the queue adapter itself.

---

### How a module is wired

**[:arrow_up: Architecture](#architecture)**

The Nest module in `shell` is the only place that knows which class stands behind which port. The cases know nothing about Nest: no `@Injectable()` and no `@Inject()`, just a constructor that takes port interfaces. The module lists what goes into that constructor, in the same order, with `ApplicationProviderHelper.create` from `libs/observability`. This is how the case of a customer order gets its ports:

```ts
// apps/customer-app/src/features/order/shell/order.module.ts
import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { IDEMPOTENCY_CORE_PORT } from '@acme-core/contracts/idempotency';
import { PRODUCT_CORE_PORT } from '@acme-core/contracts/product';

import { OrderPlaceCase } from '../application';
import {
  ORDER_LEDGER_PORT,
  ORDER_READ_REPOSITORY_PORT,
  ORDER_REPOSITORY_PORT,
  ORDER_STOCK_PORT,
} from '../outbound';

@Module({
  /*...*/
  providers: [
    /*...*/
    ApplicationProviderHelper.create(OrderPlaceCase, [
      ORDER_REPOSITORY_PORT,
      ORDER_READ_REPOSITORY_PORT,
      IDEMPOTENCY_CORE_PORT,
      ORDER_LEDGER_PORT,
      PRODUCT_CORE_PORT,
      ORDER_STOCK_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    /*...*/
  ],
})
export class OrderModule {}
```

The list is there so that mixed-up ports are caught before the app starts. A TypeScript interface doesn't exist at runtime, and `@Inject(<token>)` on a parameter doesn't check that the token fits its type. Mix up two tokens there, and the app compiles and starts, and the error shows only on the first request that calls the wrong port. In the list, each token carries the type of its port, `PortToken<IOrderStockPort>`, and `create` compares the tokens with the constructor's parameters one by one. Swap `ORDER_LEDGER_PORT` and `ORDER_STOCK_PORT`, and the build fails, so the app doesn't start:

```text
TS2322: Type 'PortToken<IOrderStockPort>' is not assignable to type 'Dependency<IOrderLedgerPort>'.
```

The compiler doesn't see a port nobody provides: an adapter missing from `providers`, or a core module missing from `imports`. Nest finds that at startup, and the app doesn't start either.

`create` also gives the case's logger its context, the name of the class, so a case takes the plain `LOGGER_PORT`.

---

---

### Domain model

**[:arrow_up: Architecture](#architecture)**

A module's rules live in its `domain` layer, in classes built on `libs/domain`:

| Class | What it gives |
| --- | --- |
| `Entity` | `id` |
| `VersionedEntity` | `id` and `version`: `isExpectedVersion` checks the [version](#row-version) from `If-Match`, and the `UPDATE` itself raises it |
| `ValueObject` | a value with no id, its `props` frozen; `equals` compares two by value |
| `DomainException` | a domain error with `code`, `message` and `details` |

**Aggregate.** All the rules of one object live in one class. The repository builds it with `reconstitute` from the rows it read, the case calls its methods, and the repository writes the result. Its fields and constructor are private, so there's no way around the checks. For example, `ProductStockAggregate` is the stock of one product, and an order, a restock and the check of what's in stock all go through it:

```ts
// core/modules/src/product-stock/domain/aggregates/product-stock.aggregate.ts
import { Entity } from '@acme-libs/domain';
import { ProductStockCoreInsufficientException } from '@acme-core/contracts/product-stock';

import type {
  IProductStockMovement,
  IProductStockReconstitute,
  IProductStockSubtraction,
} from '../types';

export class ProductStockAggregate extends Entity {
  private onHand: number;
  /*...*/
  private readonly movements: IProductStockMovement[] = [];

  public get isInStock(): boolean {
    return this.onHand > 0;
  }

  public get pendingChanges(): readonly IProductStockMovement[] {
    return this.movements;
  }

  private constructor(record: IProductStockReconstitute) {
    /*...*/
  }

  public static reconstitute(record: IProductStockReconstitute): ProductStockAggregate {
    return new ProductStockAggregate(record);
  }
  /*...*/
  public subtract(subtractions: readonly IProductStockSubtraction[]): boolean {
    const requested = subtractions.reduce((sum, { quantity }) => sum + quantity, 0);

    if (requested > this.onHand) {
      throw new ProductStockCoreInsufficientException(this.id, requested, this.onHand);
    }

    for (const { orderProductId, quantity } of subtractions) {
      this.move({ quantity: -quantity, orderProductId });
    }

    return subtractions.length > 0;
  }
  /*...*/
  private move(movement: IProductStockMovement): void {
    this.movements.push(movement);
    this.onHand += movement.quantity;
  }
}
```

`subtract` only collects movements in `pendingChanges`, and the repository inserts them as new rows.

**An aggregate with a version.** A product and a note are written [by version](#row-version), so their aggregates extend `VersionedEntity`. `NoteAggregate` holds all the rules of a note: the object it's about, the title, the text, the version, and what can be done with the note. `update` and `resolve` answer whether anything changed, and on `false` the case writes nothing.

```ts
// apps/staff-app/src/features/tools/modules/note/domain/aggregates/note.aggregate.ts
import { VersionedEntity } from '@acme-libs/domain';
/*...*/

export class NoteAggregate extends VersionedEntity {
  /*...*/
  public static readonly TITLE_MAX_LENGTH = 100;
  /*...*/
  private title: string;
  private body: string;
  private resolved: boolean;
  private revision: Nullable<INoteRevision> = null;
  /*...*/
  public get pendingChanges(): Nullable<INoteRevision> {
    return this.revision;
  }

  private constructor(record: INoteReconstitute) {
    /*...*/
    const row = `Note ${id}`;

    super(id, NoteAggregate.validVersion(version));
    /*...*/
    this.title = NoteAggregate.stored(row, 'title', NoteAggregate.titleOf(title));
    /*...*/
  }
  /*...*/
  public resolve(): boolean {
    if (this.resolved) {
      return false;
    }

    this.resolved = true;

    return true;
  }
  /*...*/
  private static titleOf(raw: string): Nullable<string> {
    const title = raw.trim();
    const { length } = Array.from(title);

    return length > 0 && length <= NoteAggregate.TITLE_MAX_LENGTH ? title : null;
  }

  private static validTitle(raw: string): string {
    const title = NoteAggregate.titleOf(raw);

    if (title === null) {
      throw new NoteTitleInvalidException(NoteAggregate.TITLE_MAX_LENGTH);
    }

    return title;
  }
  /*...*/
}
```

`update` keeps the title and the text before and after in `pendingChanges`, and the repository writes them as a revision row. The aggregate never raises the version: the repository writes `WHERE id = ? AND version = ?`, and TypeORM adds one to it in the same `UPDATE`.

**Where an object comes from.** `reconstitute(record)` builds an aggregate from the row a repository read. The constructor checks the row by the same rules as a new object, so an object with bad data can't exist, even if someone edited the row by hand: `titleOf` above serves both, but `validTitle` blames the request and `stored` blames the row. A write to such a row answers 500, since the client isn't to blame, and the log names the row and the field: `Product 7 is stored with an invalid name`. A read doesn't build an aggregate, so it answers with the row as it is. A new product isn't in the database yet, so `ProductAggregate.initCandidate` returns a candidate (checked fields for the insert), and the product becomes an aggregate after the insert, once it has an id and a creation time.

**What an aggregate gives out.** An aggregate's fields are closed, and only its methods can change them. It gives out plain objects: `toSnapshot()` with its fields, and `pendingChanges` with the rows to insert or delete, which only the repository reads. The case and the adapters build the response, the log line and the ledger entry from the snapshot. The snapshot's type lives in `domain/types/snapshots`, and what an aggregate is built from lives in `domain/types/data`.

**Value object.** A value several modules need, or one with a rule of its own, lives in `core/domain`. There are five of them. `EmailValue` lowercases the address, trims spaces at the edges and accepts the same addresses as `@IsEmail()` in the DTOs. `PasswordValue` accepts 12 to 256 characters. `SkuValue` accepts a code that matches `^[A-Z0-9][A-Z0-9-]{2,63}$`. `ProductNameValue` trims spaces at the edges and accepts 1 to 255 characters. `RestockQuantityValue` accepts only a whole number of units from 1 to 100,000. The limits are public constants, and the request DTOs take them from there, so a rule is written once.

**Errors.** A module has one base exception (`ProductCoreBaseException extends DomainException`), an enum of codes (`ProductCoreExceptionCodeEnum`) and a class per error: `ProductCoreOutOfStockException`, `ProductCoreSkuTakenException` and others. An error gets to HTTP like this:

1. The domain or a case throws an exception with a code, for example `PRODUCT_OUT_OF_STOCK`.
2. The module filter `ProductHttpExceptionFilter`, a subclass of `DomainHttpExceptionFilter`, finds the code in its `STATUS` table and turns the exception into an HTTP response: 409 with `code`, `message` and `details`.
3. The global filter writes the response in the [common format](#error-format). If the code isn't in the table, the exception reaches the global filter as is and becomes a 500.

The exceptions of a core module lie in its contract. A feature either maps them in its own filter, the way `ProductHttpExceptionFilter` maps the product ones and `OrderHttpExceptionFilter` maps `IDEMPOTENCY_KEY_REUSED` to 422, or turns them into its own in the adapter, the way `OrderStockCoreAdapter` turns `ProductStockCoreInsufficientException` into `OrderStockInsufficientException`.

Here's the whole chain for the product: the base exception, one of the errors, the module filter and its base class from `libs/http`.

```ts
// core/contracts/src/product/errors/exceptions/base/product-core-base.exception.ts
import { DomainException } from '@acme-libs/domain';

import type { ProductCoreExceptionCodeEnum } from '../../codes/product-core-exception-code.enum';

export abstract class ProductCoreBaseException extends DomainException {
  public abstract override readonly code: ProductCoreExceptionCodeEnum;
}
```

```ts
// core/contracts/src/product/errors/exceptions/product-core-out-of-stock.exception.ts
import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreOutOfStockException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK;

  constructor(
    productId: string,
    message = `Product ${productId} has no stock, restock it before publishing`,
  ) {
    super(message);
  }
}
```

```ts
// apps/staff-app/src/features/catalog/modules/product/presentation/filters/product-http-exception.filter.ts
import { Catch, HttpStatus, type Type } from '@nestjs/common';

import { DomainHttpExceptionFilter, VersionDetailsResponseDto } from '@acme-libs/http';
import {
  ProductCoreBaseException,
  ProductCoreExceptionCodeEnum,
} from '@acme-core/contracts/product';

import { ProductBaseException, ProductExceptionCodeEnum } from '../../domain';
import { ProductTagNotFoundDetailsResponseDto } from '../dto';

type ProductHttpException = ProductBaseException | ProductCoreBaseException;

@Catch(ProductBaseException, ProductCoreBaseException)
export class ProductHttpExceptionFilter extends DomainHttpExceptionFilter<ProductHttpException> {
  public static readonly STATUS: Record<ProductHttpException['code'], HttpStatus> = {
    /*...*/
    [ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_SKU_TAKEN]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH]: HttpStatus.PRECONDITION_FAILED,
    [ProductExceptionCodeEnum.PRODUCT_TAG_NOT_FOUND]: HttpStatus.UNPROCESSABLE_ENTITY,
    /*...*/
  };
  public static readonly DETAILS: Partial<Record<ProductHttpException['code'], Type<unknown>>> = {
    [ProductExceptionCodeEnum.PRODUCT_TAG_NOT_FOUND]: ProductTagNotFoundDetailsResponseDto,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT]: VersionDetailsResponseDto,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH]: VersionDetailsResponseDto,
  };

  protected readonly status = ProductHttpExceptionFilter.STATUS;
}
```

```ts
// libs/http/src/filters/domain-http-exception.filter.ts
import { HttpException, type ArgumentsHost, type HttpStatus } from '@nestjs/common';

import { DomainException } from '@acme-libs/domain';

import { HttpExceptionFilter } from './http-exception.filter';

export abstract class DomainHttpExceptionFilter<
  TException extends DomainException,
> extends HttpExceptionFilter {
  protected abstract readonly status: Readonly<Record<TException['code'], HttpStatus>>;

  public override catch(exception: unknown, host: ArgumentsHost): void {
    const answered = this.answer(exception);

    super.catch(answered, host);
  }

  private answer(exception: unknown): unknown {
    if (!(exception instanceof DomainException) || !Object.hasOwn(this.status, exception.code)) {
      return exception;
    }

    const statusCode = this.status[exception.code as TException['code']];
    const { code, message, details } = exception;

    return new HttpException({ statusCode, code, message, details }, statusCode);
  }
}
```

How to add your own error is in [How to return your own error](#how-to-return-your-own-error).

---

---

### How modules call each other

**[:arrow_up: Architecture](#architecture)**

A feature doesn't import another feature. Everything it needs from outside it gets through its own port:

1. The feature declares a port in `outbound` in its own terms, like `ORDER_LEDGER_PORT` with `appendPlaced`.
2. The feature's case calls that port.
3. An adapter in `infrastructure/core-adapters` implements the port and turns the call into a core module command: `OrderLedgerCoreAdapter` calls `LEDGER_CORE_PORT.enqueue` from `@acme-core/contracts`.
4. The feature's `shell` module imports `LedgerCoreModule`, which provides `LedgerCoreQueueAdapter` under the `LEDGER_CORE_PORT` token.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    subgraph F["order feature, customer-app"]
        CASE["OrderPlaceCase"] -- "appendPlaced" --> PORT["feature port<br/>IOrderLedgerPort"]
        PORT -- "implemented by" --> AD["OrderLedgerCoreAdapter"]
    end
    subgraph L["ledger core module"]
        FA["queue adapter<br/>LEDGER_CORE_PORT"]
    end
    AD -- "enqueue" --> FA
    FA --> Q[("ledger-append<br/>queue")]
```

Here's the port, the adapter and the module of the order feature:

```ts
// apps/customer-app/src/features/order/outbound/ports/order-ledger.port.ts
import type { PortToken } from '@acme-libs/toolkit';

import type { IOrderLedgerAppendPlacedCommand } from '../types';

export interface IOrderLedgerPort {
  appendPlaced(command: IOrderLedgerAppendPlacedCommand): Promise<void>;
}

export const ORDER_LEDGER_PORT: PortToken<IOrderLedgerPort> = Symbol('ORDER_LEDGER_PORT');
```

```ts
// apps/customer-app/src/features/order/infrastructure/core-adapters/order-ledger-core.adapter.ts
import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  ORDER_LEDGER_PORT,
  type IOrderLedgerAppendPlacedCommand,
  type IOrderLedgerPort,
} from '../../outbound';

@Injectable()
export class OrderLedgerCoreAdapter implements IOrderLedgerPort {
  public static readonly PROVIDER: ClassProvider<IOrderLedgerPort> = {
    provide: ORDER_LEDGER_PORT,
    useClass: OrderLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendPlaced(command: IOrderLedgerAppendPlacedCommand): Promise<void> {
    const { id, customerId, createdAt, lines } = command.order;

    await this.ledger.enqueue({
      operationKey: `order-placed:${id}`,
      subjectType: LedgerSubjectTypeEnum.ORDER,
      subjectId: id,
      action: LedgerActionEnum.ORDER_PLACED,
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: customerId,
      payload: {
        customerId,
        orderProducts: lines.map((line) => ({ id: line.id, product: { id: line.productId } })),
      },
      occurredAt: createdAt,
    });
  }
}
```

```ts
// apps/customer-app/src/features/order/shell/order.module.ts
import { Module } from '@nestjs/common';

import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';

import { OrderLedgerCoreAdapter } from '../infrastructure';

@Module({
  imports: [IdempotencyCoreModule, LedgerCoreModule, ProductCoreModule, ProductStockCoreModule],
  /*...*/
  providers: [
    /*...*/
    OrderLedgerCoreAdapter.PROVIDER,
    /*...*/
  ],
})
export class OrderModule {}
```

Common modules are reached the same way, through `common-adapters`, and libs through `lib-adapters`. Work that doesn't need to happen in the request goes to a [queue](#queues), and a `processor-app` processor runs it.

So a feature has one spot where it depends on an API it doesn't own: its adapter. If a core module changes a command, the breakage stops at the adapter and doesn't spread into the feature's cases and domain, so there's one place to fix. And a case's unit spec mocks its own narrow port, not the whole ledger API. A port and an adapter that only repeat the core module's own aren't needed: `OrderPlaceCase` calls `IDEMPOTENCY_CORE_PORT.run` itself, and `ProductPublishCase` calls `PRODUCT_CORE_PORT.publish`.

---

---

### Product feature walkthrough

**[:arrow_up: Architecture](#architecture)**

Publishing, `POST /api/catalog/products/:productId/publish`, goes through two modules. The product feature of `staff-app`, `apps/staff-app/src/features/catalog/modules/product`, takes the request. The product core module, `core/modules/src/product`, holds the lifecycle, because `processor-app` changes products too. Here are the files that work on publishing: for each module, the Nest module that wires it comes first, then the rest in request order:

| Module | Layer | File | What it does |
| --- | --- | --- | --- |
| feature | `shell` | `product.module.ts` | the feature's assembly and the only thing it exposes through `index.ts`; the group module `CatalogModule` imports it. It registers the controller, [lists the ports of each case](#how-a-module-is-wired) and imports `ProductCoreModule` and `TagCommonModule`, whose facades the cases and the adapter need |
| feature | `presentation` | `product.controller.ts` | the `publish` route: the `product:write` permission, `If-Match` into `expectedVersion`, the case call |
| feature | `presentation` | `dto/params/product-id.param.dto.ts`, `dto/responses/product.response.dto.ts` | `productId` validation, the response shape |
| feature | `presentation` | `filters/product-http-exception.filter.ts` | error codes of the feature and of the core module → HTTP statuses |
| feature | `application` | `cases/product-publish.case.ts` | says that a staff user is publishing and calls `PRODUCT_CORE_PORT.publish` |
| core | `shell` | `product-core.module.ts` | the core module's assembly: puts `ProductCoreFacade` under the `PRODUCT_CORE_PORT` token, lists the ports of the cases and services, puts the repositories and adapters under the tokens of their ports |
| core | `presentation` | `product-core.facade.ts` | the core module's entry point: a method per case |
| core | `application` | `cases/product-core-publish.case.ts` | the scenario: check the stock, publish, after the commit invalidate the catalog cache and send an entry to the ledger |
| core | `application` | `services/product-core-write.service.ts` | the write shared by updating, publishing and archiving: read, version check, `UPDATE` and a reread in one transaction, an after-commit hook |
| core | `domain` | `aggregates/product.aggregate.ts` | the rule: an active product stays as it is, others become `active` if they're in stock |
| core | `outbound` | `ports/product-core-repository.port.ts`, `product-core-catalog-cache.port.ts`, `product-core-ledger.port.ts` | what the case and the service need from outside, in the module's own terms |
| core | `infrastructure` | `persistence/repositories/product-core.repository.ts` | `SELECT ... FOR UPDATE` and `UPDATE product ... WHERE id = ? AND version = ?`, builds the aggregate from a row |
| core | `infrastructure` | `cache/product-core-catalog-cache.adapter.ts` | invalidating the catalog cache through `CACHE_PORT` from `libs/cache` |
| core | `infrastructure` | `core-adapters/product-core-ledger-core.adapter.ts` | the operation key and the `LEDGER_CORE_PORT.enqueue` command |

How the request goes:

1. Guards check the token and the `product:write` permission, the pipe checks `productId` ([HTTP on a request](#http-on-a-request)).
2. The controller reads `If-Match` and calls `ProductPublishCase` with `productId`, `expectedVersion` and the id of the current user for the ledger.
3. `ProductPublishCase` adds the type of the actor, `staff-user`, and calls `PRODUCT_CORE_PORT.publish`. Behind the token is `ProductCoreFacade`, and it calls `ProductCorePublishCase`.
4. The core case hands `ProductCoreWriteService.writeLocked` two functions: what to do with the product, and what to do after the commit. In one transaction the service takes the product row under a [lock](#row-locks), compares the [version](#row-version), calls the first function, runs the `UPDATE` and rereads the product. The first function asks the stock core module whether the product is in stock and passes the answer to `product.publish()`: with zero or less, the aggregate throws `ProductCoreOutOfStockException` and nothing is written.
5. If the product was already active, `publish()` returns `false`: no `UPDATE`, no hook, and the case logs `Product publish was a no-op`. The cache and the ledger stay untouched.
6. If the status changed, the [hook](#after-commit-hooks) invalidates the catalog cache through `PRODUCT_CORE_CATALOG_CACHE_PORT` and sends `product-published` through `PRODUCT_CORE_LEDGER_PORT`.
7. The controller returns the stored product as `ProductResponseDto`. If an exception of the feature or of the core module is thrown along the way, [`ProductHttpExceptionFilter`](#domain-model) turns it into a status: 404, 409 or 412.

The controller method, the feature's case, the core module's case and the aggregate's method:

```ts
// apps/staff-app/src/features/catalog/modules/product/presentation/product.controller.ts
import { Controller, HttpCode, HttpStatus, Param, Post, UseFilters } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses, ApiIfMatchHeader, IfMatch } from '@acme-libs/http';
import { ProductCoreExceptionCodeEnum } from '@acme-core/contracts/product';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { Maybe } from '@acme-libs/toolkit';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { ProductIdParamDto, ProductResponseDto } from './dto';
import { ProductHttpExceptionFilter } from './filters/product-http-exception.filter';

@ApiTags('Catalog/Product')
@UseFilters(ProductHttpExceptionFilter)
@Controller('catalog/products')
export class ProductController {
  /*...*/
  @Post(':productId/publish')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_WRITE)
  @ApiIfMatchHeader()
  @ApiOperation({
    summary: 'Publish a draft or archived product to the customer catalog (optimistic concurrency)',
  })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [
      ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND,
      ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK,
      ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH,
    ],
  })
  public async publish(
    @Param() params: ProductIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<ProductResponseDto> {
    const { productId } = params;
    const { id: actorId } = user;

    return await this.publishCase.execute({ productId, expectedVersion, actorId });
  }
  /*...*/
}
```

```ts
// apps/staff-app/src/features/catalog/modules/product/application/cases/product-publish.case.ts
import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductPublishCommand } from '../types';

export class ProductPublishCase {
  constructor(private readonly product: IProductCorePort) {}

  public async execute(command: IProductPublishCommand): Promise<IProductCoreView> {
    const { productId, expectedVersion, actorId } = command;

    return await this.product.publish({
      productId,
      expectedVersion,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId,
    });
  }
}
```

```ts
// core/modules/src/product/application/cases/product-core-publish.case.ts
import type { IProductCorePublishCommand, IProductCoreView } from '@acme-core/contracts/product';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreWriteView } from '../types';

export class ProductCorePublishCase {
  /*...*/
  public async execute(command: IProductCorePublishCommand): Promise<IProductCoreView> {
    const { productId, expectedVersion } = command;
    const { product, isChanged } = await this.writeService.writeLocked(
      { productId, expectedVersion },
      (current) => this.publish(current),
      (writeView) => this.announce(command, writeView),
    );

    if (!isChanged) {
      this.logger.info({ id: productId }, 'Product publish was a no-op');
    }

    return product;
  }

  private async publish(product: ProductAggregate): Promise<boolean> {
    const isInStock = await this.productStock.lockIsInStock({ productId: product.id });

    return product.publish(isInStock);
  }

  private async announce(
    command: IProductCorePublishCommand,
    writeView: IProductCoreWriteView,
  ): Promise<void> {
    const { actorType, actorId } = command;
    const { previous, product } = writeView;
    const { status: previousStatus } = previous;

    await this.catalogCache.invalidate();
    await this.ledger.appendPublished({ product, previousStatus, actorType, actorId });

    this.logger.info({ id: product.id }, 'Product published');
  }
}
```

```ts
// core/modules/src/product/domain/aggregates/product.aggregate.ts
import { VersionedEntity } from '@acme-libs/domain';
import { ProductStatusEnum } from '@acme-core/domain/product';
import { ProductCoreOutOfStockException } from '@acme-core/contracts/product';

export class ProductAggregate extends VersionedEntity {
  /*...*/
  public publish(isInStock: boolean): boolean {
    if (this.isOnSale) {
      return false;
    }

    if (!isInStock) {
      throw new ProductCoreOutOfStockException(this.id);
    }

    this.status = ProductStatusEnum.ACTIVE;

    return true;
  }
  /*...*/
}
```

Neither the cases nor the aggregate know there's TypeORM, Redis and a queue behind the ports: you only see that in `infrastructure` and in the `shell` modules.

---

---

### Shared libs

**[:arrow_up: Architecture](#architecture)**

| Lib | What's in it |
| --- | --- |
| `app` | `AppSetupBaseModule` and `AppBootstrap`: the common startup of all three apps |
| `auth` | token and permission guards, the `@Public()`, `@RequiresPermission()` and `@CurrentUser()` decorators |
| `cache` | [cache-aside](#caching) on Redis behind `CACHE_PORT` |
| `config` | Joi schema fragments, `ConfigValueProvider`, Redis and TLS settings ([Configuration](#configuration)) |
| `contracts` | the libs' ports and types: a module depends on the contract, not the implementation |
| `credentials` | argon2 password hashing and JWT tokens |
| `database` | the TypeORM connection, snake_case column names, the base repository, MySQL error codes |
| `domain` | base domain classes: `Entity`, `VersionedEntity`, `ValueObject`, `DomainException` |
| `health` | [liveness and readiness](#health): the checks and the controller all three apps share |
| `http` | everything [HTTP](#http): the error filter, input validation, limits, CORS, `If-Match`, `Idempotency-Key`, pagination |
| `kernel` | the vocabulary that isn't about the shop: enums for apps, token audiences, health; the longest idempotency key |
| `local-storage` | the request context on `nestjs-cls`: [`correlationId`](#correlation-id) and transaction |
| `observability` | logs, traces, `correlationId`, [a case's dependency list](#how-a-module-is-wired) ([Observability](#observability)) |
| `openapi` | the [API reference](#api-reference) |
| `queue` | the BullMQ connection |
| `testing` | e2e and spec helpers |
| `toolkit` | small helpers for every layer: semaphore, deadline, retries, OCC, pagination, utility types |

Libs know nothing about the apps, core or the shop: they may import only other libs, and the words of the shop are left only in the texts of the [API reference](#api-reference): the app descriptions and an example of an error. So the catalog's cache keys are in `core/contracts/src/product`, not in `libs/cache`.

A lib's folders depend on what the lib is for:

| What the lib is for | Libs | Folders |
| --- | --- | --- |
| shared vocabulary and functions | `domain`, `kernel`, `toolkit` | one per topic |
| contracts of the other libs | `contracts` | one per lib, with `ports` and `types` inside |
| implementing a port from `contracts` | `cache`, `credentials`, `database/orm`, `local-storage/transactional` | [module layers](#module-layers). A folder in `infrastructure` is named after its port: the adapter of `cache-store.port.ts` is in `store` |
| app setup | `app`, `auth`, `config`, `http`, `observability`, `openapi`, `queue` | one per topic. A module with `forRoot()` is called `<Topic>SetupModule` |
| routes shared by the apps | `health` | module layers |
| tests | `testing` | one per topic |

A lib with module layers is built by the rules of a module. Its cases know nothing about Nest, and its module lists their ports with [`ApplicationProviderHelper.create`](#how-a-module-is-wired). The facade under a port from `contracts` and the controller are in `presentation`, and `shell` holds only the Nest module. A layer is there when it has work: `credentials` has no `application`, its facade calls the hasher and the token adapter through their ports itself, and in `database/orm` the adapter implements `ORM_PORT` directly.

In a topic folder all files lie side by side, and the file name gives the role: `throttle.guard.ts`, `throttle-redis.storage.ts`. The only subfolder is `spec/`.

What a lib gives cases and services is either a port or a helper. It's a port if at least one of these is true:

- it needs the network, the database, Redis, a signing key or a setting while a request runs;
- it holds a connection or state that lives as long as the app;
- a case spec has to replace its result.

Otherwise it's a helper, like `OccRetryHelper` or `PaginationHelper`: a class with static methods only, no constructor and no `@Injectable()`. Everything it needs comes as arguments, and in a case spec it runs for real, without a mock.

There are two exceptions. `EnvHelper`, `TlsHelper`, `RedisConfigHelper` and `TracerHelper` work while the app is still being put together, when there's nothing to inject yet. And `CorrelationContextHelper` is used without a port, and so is `PinoLogger` in adapters. Cases write logs through `LOGGER_PORT`.

---

---

### Names

**[:arrow_up: Architecture](#architecture)**

- Common module symbols carry `Common`, core module symbols carry `Core`: `TagCommonModule`, `TAG_COMMON_PORT`, `LedgerCoreModule`, `LEDGER_CORE_PORT`. Features have no infix. So a feature and a core module can share a name (`product`), and the name tells you where it lives.
- A feature inside a group is named without the group: `RoleModule`, not `AccessRoleModule`.
- A file is named after its module and role: `order-ledger-core.adapter.ts`, `product-stock-core-subtract.case.ts`.

---

---

### Architecture lint

**[:arrow_up: Architecture](#architecture)**

`eslint-plugin-boundaries` checks the import rules. It's wired into the shared `eslint.config.mjs`, so it works on any ESLint run: `yarn lint` in the pre-commit git hook checks the staged `.ts` files, `yarn lint:fix` and `yarn lint:all` check the whole repository. CI runs `yarn lint:all`. Each file category is its own file in `lint/boundaries/layers/{apps,core,libs,repo,root}`, and its path mirrors the category: `layers/apps/features/unit/domain.mjs` describes a feature's domain. A category holds a path glob (`pattern`) and an `allow` list: what the category's files may import. Anything not on the list is forbidden.

For example, a feature's domain may import only `@acme-libs/domain`, `@acme-libs/kernel`, `@acme-libs/toolkit`, `@acme-core/domain` and its own domain, with no Nest and no TypeORM. And an adapter in `core-adapters` may import `@acme-core/contracts` and its feature's `domain` and `outbound`, but not the feature's other layers. Here's the category of a feature's domain:

```js
// lint/boundaries/layers/apps/features/unit/domain.mjs
export const appsFeaturesUnitDomain = {
  category: 'apps:features:unit:domain',
  pattern: 'apps/*/src/features/{*,*/modules/*}/domain/**',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/domain',

    '@acme-<app>/features/<unit>/domain',
  ],
};
```

The `allow` list is closed: a new dependency, like TypeORM in a domain, won't slip in unnoticed. It has to be written into the category file explicitly, and that shows up in review.

A few more structural lint rules:

- Every file in `apps`, `core` and `libs` falls into exactly one category. A file in a folder the lint doesn't know is an error: a new folder means deciding what it may do. An import that doesn't belong to any category is an error too.
- A lib is imported by its root: `@acme-libs/cache`, not `@acme-libs/cache/shell/...`. The only deeper imports allowed are the contracts (`@acme-libs/contracts/<lib>`) and `@acme-libs/observability/tracer/tracer-start`. `@acme-core/entities`, `@acme-core/queues` and an app's entities `@acme-<app>/common/entities` are also imported by their root, and `@acme-core/domain` by topic: `@acme-core/domain/product`. Specs and e2e may go deeper.
- Inside a module, an import from another layer goes through that layer's `index.ts`: `../outbound`, not `../outbound/ports/order-ledger.port`. The `types/` and `errors/` folders are imported through their `index.ts` too.
- The inner layers have a few rules of their own. In `application`, `domain` and `outbound`, no name says how a thing is done: `job`, `queue`, `redis`, `ttl` and the like belong to the adapters. The exceptions are the modules these words are about: the `queue` feature, `idempotency` and `libs/cache`. A case or a service doesn't take a string, a number or a boolean in its constructor: a setting comes in the command or stays in its adapter. And it writes a log line out where it logs it, an object literal and a string, so you can see at a glance what goes to the log.
- The lint has no right nobody uses: when the last import goes, its line in `allow` goes too.
- Only the e2e test of a script, `apps/<app>/test/scripts/<script>/<script>.e2e.ts`, may import `child_process`: it runs the script as a separate process. The other e2e tests may not.

---

---

### Structure specs

**[:arrow_up: Architecture](#architecture)**

What the lint can't check, the specs in `spec/` do. They run with the unit tests (`yarn test:unit`):

- an app with a route that has `@RequiresPermission()` mounts `AuthPermissionSetupModule`: without it, nobody checks the permission;
- every route handler has a test case in its module's e2e class, and the suite runs that test case. A controller from `libs/` needs this in every app that mounts it;
- every lib Nest module and every request, query and param DTO with validation has its own spec next to it, even though code coverage won't ask for that. Controllers and facades have no specs: the e2e suites run them;
- jest finds exactly the specs git holds: none drops out of the run because of the config;
- `nest-cli.json` has a project per import alias, and its folders, entry file and `tsconfig` exist;
- `.nvmrc` holds a full Node version, and every Node image in the `Dockerfile` has the same one. CI takes its version from `.nvmrc`, so the tests and the image run on one Node. To update Node, change `.nvmrc` and the `Dockerfile` together: [Dependabot](#dependency-updates) changes only the `Dockerfile`;
- unit tests run in UTC, the zone `jest/jest-unit.config.js` sets: without it they would run in the zone of the machine;
- a temporary exception from the rules is recorded in `spec/repo/transition-windows.spec.ts` with an owner and a review date, and a window past its date fails the specs. There are no open windows right now;
- the lint rules themselves catch violations and let the allowed through, in `spec/architecture` and `spec/syntax`. The `spec/architecture` folders repeat `lint/boundaries/layers`: the rules of `layers/libs/cache` and the other libs are checked in `spec/architecture/libs`.

---

---

### How to add a feature

**[:arrow_up: Architecture](#architecture)**

1. Create `apps/<app>/src/features/<feature>` (in `staff-app`, inside a group: `features/<group>/modules/<feature>`) with the [layers](#module-layers) you need and an `index.ts` that exports only the Nest module.
2. Add the module to `features/index.ts` (or to the group's `modules/index.ts`), and the group to `AppModule`.
3. For everything the feature takes from outside, declare a [port](#how-modules-call-each-other) in `outbound` and an adapter in `infrastructure`, and list the case's ports in the `shell` module with [`ApplicationProviderHelper.create`](#how-a-module-is-wired). If the method already exists in a core or common module, import that module into the feature's `shell` module.
4. If a method is needed by a second app or a second module, move it up into a core or common module.
5. Add routes following [How to add a route](#how-to-add-a-route).

**[:grey_question: Task index](#task-index)**

---

---

### How to check the architecture

**[:arrow_up: Architecture](#architecture)**

- Import `@nestjs/common` into any feature's domain and run `yarn lint:all`: the lint says the domain can't have it.
- Import something from one feature into another feature's case: an error too.
- Take `PinoLogger` instead of `ILoggerPort` in a case, or name a method of a port `enqueueOrder`: the lint refuses both.
- Put a file in a folder the lint doesn't know, like `features/<feature>/helpers/x.ts`, and run `yarn lint:all`: the lint says the file doesn't fall into any category.

**[:grey_question: Task index](#task-index)**

---

---

---

## Mechanisms

**[:arrow_up: Contents](#contents)**

A request to `staff-app` or `customer-app` goes through these parts in order. First comes the common [HTTP layer](#http): headers, CORS and throttling, and then input validation and the common error format. A guard checks the [token and the permissions](#authorization). The case opens a [transaction](#database-and-transactions), and all its database queries run in it. If the route has an [idempotency key](#idempotency), the case claims it before the transaction and stores the response inside it. The catalog is read through the [cache](#caching), and product updates invalidate it after the commit. Also after the commit, jobs go to the [queues](#queues), and `processor-app` runs them. All along, the apps write [logs and traces](#observability) with one `correlationId`.

1. [HTTP](#http)
2. [Authorization](#authorization)
3. [Database and transactions](#database-and-transactions)
4. [Idempotency](#idempotency)
5. [Caching](#caching)
6. [Queues](#queues)
7. [Observability](#observability)
8. [Configuration](#configuration)
9. [API](#api)

---

---

### HTTP

**[:arrow_up: Mechanisms](#mechanisms)**

Everything that's the same for every route in all three apps: input validation, the error format, and pagination. Security headers, CORS and throttling are plugged in here too, but they're described in [Security](#security). The code lives in `libs/http` and gets plugged in through `AppSetupBaseModule` from `libs/app`.

1. [HTTP at startup](#http-at-startup)
2. [HTTP on a request](#http-on-a-request)
3. [Input validation](#input-validation)
4. [Error format](#error-format)
5. [Pagination](#pagination)
6. [HTTP settings](#http-settings)
7. [How to return your own error](#how-to-return-your-own-error)
8. [How to check HTTP](#how-to-check-http)

---

#### HTTP at startup

**[:arrow_up: HTTP](#http)**

- `AppSetupBaseModule` plugs into every app the security headers and CORS, throttling, the global `HttpExceptionFilter` and the global `StrictValidationPipe`.
- `AppBootstrap` puts the `API_PREFIX` prefix (`api` in the examples) on every route, plugs in the API reference and starts listening on `PORT`.
- The apps run on the Nest `NodeAdapter` from `@nestjs/platform-node`, straight on `node:http`, with no Express. `AppHttpAdapter` creates it before Nest builds the modules, so it reads `HTTP_TRUSTED_PROXIES` itself, from the environment or the app's env file: that's how the app finds the client's real IP. It takes the value only if it passes the rule of the config schema. Otherwise it trusts no proxy, and the config check stops the start with this error among the others.
- The [throttling](#throttling) counters get their own Redis connection, with the same settings as [the cache](#cache-at-startup): if Redis is down, commands fail right away instead of waiting.

What's plugged in and in what order is easiest to see in the code:

```ts
// libs/app/src/setup/app-setup-base.module.ts
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import type { DynamicModule } from '@nestjs/common';

import { CacheModule } from '@acme-libs/cache';
import { OrmModule } from '@acme-libs/database';
import {
  HttpExceptionFilter,
  HttpSecuritySetupModule,
  StrictInputInterceptor,
  StrictValidationPipe,
  ThrottleSetupModule,
} from '@acme-libs/http';
import { LocalStorageSetupModule } from '@acme-libs/local-storage';
import { LoggerSetupModule, TracerSetupModule } from '@acme-libs/observability';
import { BullSetupModule } from '@acme-libs/queue';

import type { IAppSetupBaseOptions } from './app-setup-base.options';

export class AppSetupBaseModule {
  protected static setup(options: IAppSetupBaseOptions): DynamicModule {
    const { appName, config, entities, imports = [] } = options;

    return {
      module: this,
      imports: [
        config,
        BullSetupModule.forRoot(),
        CacheModule.forRoot(),
        HttpSecuritySetupModule.forRoot(),
        LocalStorageSetupModule.forRoot(),
        LoggerSetupModule.forRoot(appName),
        OrmModule.forRoot(entities),
        ThrottleSetupModule.forRoot(appName),
        TracerSetupModule.forRoot(),
        ...imports,
      ],
      providers: [
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_INTERCEPTOR, useClass: StrictInputInterceptor },
        { provide: APP_PIPE, useClass: StrictValidationPipe },
      ],
    };
  }
}
```

```ts
// libs/app/src/bootstrap/app-bootstrap.ts
import { ApiReference } from '@acme-libs/openapi';

export class AppBootstrap {
  /*...*/
  public async execute(): Promise<void> {
    this.app.useLogger(this.logger);
    this.app.setGlobalPrefix(this.prefix);
    this.app.enableShutdownHooks();

    ApiReference.setup(this.app, this.appName);

    await this.app.listen(this.port);

    this.logger.log(`${this.appName} is listening on port ${this.port}`, AppBootstrap.name);
  }
}
```

```ts
// libs/app/src/http-adapter/app-http-adapter.ts
import { NodeAdapter } from '@nestjs/platform-node';
import { existsSync, readFileSync } from 'fs';
import { parseEnv } from 'util';

import { ConfigSchema, EnvHelper } from '@acme-libs/config';
import type { AppNameEnum } from '@acme-libs/kernel';

export class AppHttpAdapter {
  private static readonly TRUSTED_PROXIES = 'HTTP_TRUSTED_PROXIES';

  public static create(appName: AppNameEnum): NodeAdapter {
    const trustProxy = AppHttpAdapter.trustedProxies(appName);

    return new NodeAdapter(trustProxy === '' ? {} : { trustProxy });
  }

  private static trustedProxies(appName: AppNameEnum): string {
    const key = AppHttpAdapter.TRUSTED_PROXIES;
    const files = EnvHelper.appEnvFilePaths(appName).filter((file) => existsSync(file));
    const fileValues = files.map((file) => parseEnv(readFileSync(file, 'utf8'))[key]);
    const value = process.env[key] ?? fileValues.findLast((fileValue) => fileValue !== undefined);
    const { error } = ConfigSchema.TRUSTED_PROXIES.validate(value);

    return error === undefined && value !== undefined ? value : '';
  }
}
```

---

#### HTTP on a request

**[:arrow_up: HTTP](#http)**

A request goes through the Nest layers in order:

1. Middleware: security headers, CORS, [`correlationId`](#correlation-id).
2. Guards: throttling and [authorization](#authorization).
3. Pipe: validating and converting path params, query and body.
4. The route handler.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    REQ["request"] --> MW["middleware<br/>headers, CORS,<br/>correlationId"]
    MW --> GU["guards<br/>throttling,<br/>authorization"]
    GU --> PI["pipe<br/>input validation"]
    PI --> H["route handler"]
    H --> OK["response"]
    GU & PI & H -. "exception" .-> MF["module filter<br/>domain code → status"]
    MF -.-> GF["global filter<br/>log and common format"]
    MW -. "exception" .-> GF
    GF -.-> ERR["error response"]
```

An exception from the guards, the pipe or the handler is seen first by the [module's filter](#domain-model), if one is on the controller, and it turns a domain error into an HTTP status. Then the global filter logs it and answers in the common format. An exception from middleware never reaches the controller and goes straight to the global filter.

---

#### Input validation

**[:arrow_up: HTTP](#http)**

Path params, query and body are described by DTOs with `class-validator` decorators, and the global `StrictValidationPipe` checks them:

- A field that isn't in the DTO is an error, not a value quietly dropped (`whitelist` + `forbidNonWhitelisted`).
- A route without a query DTO refuses any query parameter, and a `POST`, `PUT` or `PATCH` without a body DTO refuses any body field. The global `StrictInputInterceptor` checks this before the handler and answers with the same 400 `VALIDATION_FAILED`.
- A field that can be left out is marked with `@IsOptionalField()`. `null` in it isn't the same as leaving it out, it's an error. `@IsOptional()` from `class-validator` lets `null` through, so the lint forbids it.
- The data becomes a DTO instance, and query strings become numbers where there's `@Type(() => Number)`.
- Ids in the API are strings of digits, like `"12"`: in the database they're `BIGINT`, which doesn't fit in a JavaScript number. `@IsEntityId()` checks them: a positive integer of up to 19 digits.
- `@Trim()` trims a string field before the checks, so a value of spaces alone fails `@MinLength(1)`. It's on the names of a role, a product and a tag, on the description of a role, on the subject id, title and body of a note and on emails, never on passwords.
- `@MaxChars()` limits the length of a string in characters, the way the domain counts them, so an emoji counts as one. `@MaxLength()` counts almost the same, but it leaves out the invisible code that turns a symbol into an emoji: a string at the very limit can pass it and still get a 400 from the domain. `@MaxChars()` is on the title and body of a note.
- `@IsEntityIdList()` and `@IsEnumList()` describe a list of ids or of enum values together with its size limit in one decorator.

```ts
// libs/http/src/validation/strict-validation.pipe.ts
import { ValidationPipe } from '@nestjs/common';

export class StrictValidationPipe extends ValidationPipe {
  /*...*/
  constructor() {
    super({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => StrictValidationPipe.toException(errors),
    });
  }
  /*...*/
}
```

A validation error is 400 `VALIDATION_FAILED`, and `details.fields` lists the fields and what's wrong with each; the path to a nested field uses dots. For example, here's the order body:

```ts
// apps/customer-app/src/features/order/presentation/dto/requests/order-place.request.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray } from 'class-validator';

import { IsEntityId } from '@acme-libs/http';

export class OrderPlaceRequestDto {
  @IsEntityId({
    example: ['100', '100', '103'],
    description: 'One product id per unit: a repeated id orders one more unit',
    each: true,
  })
  @ApiProperty({ minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  public productIds: string[];
}
```

An order with `"productIds": ["abc"]` gets this response:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "The request is not valid",
  "details": {
    "fields": [
      { "field": "productIds", "messages": ["each value in productIds must be a positive integer"] }
    ]
  }
}
```

A body that isn't valid JSON is also 400 `VALIDATION_FAILED`, with an empty `details.fields`.

---

#### Error format

**[:arrow_up: HTTP](#http)**

All errors from all apps come in one shape: `statusCode`, `code`, `message` and `details` (an object or `null`). `code` is:

- the code of the module that refused, like `PRODUCT_NOT_FOUND` or `AUTH_INVALID_CREDENTIALS`;
- `VALIDATION_FAILED` from input validation;
- the code of a refused header: `IF_MATCH_INVALID`, `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_KEY_INVALID`;
- otherwise, the name of the HTTP status: `NOT_FOUND`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`.

The global `HttpExceptionFilter` builds this body:

```ts
// libs/http/src/filters/http-exception.filter.ts
import { Catch, HttpException, HttpStatus, type ExceptionFilter } from '@nestjs/common';

import type { ErrorResponseDto } from '../errors/error.response.dto';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  /*...*/
  private static toBody(answered: HttpException): ErrorResponseDto {
    const statusCode = answered.getStatus();
    const response = answered.getResponse();
    const fields: { code?: unknown; details?: unknown } =
      typeof response === 'string' ? {} : response;
    const code =
      typeof fields.code === 'string' ? fields.code : HttpExceptionFilter.codeOf(statusCode);
    const details = HttpExceptionFilter.isRecord(fields.details) ? fields.details : null;

    return { statusCode, code, message: answered.message, details };
  }

  private static codeOf(statusCode: number): string {
    return statusCode in HttpStatus
      ? HttpStatus[statusCode]
      : HttpExceptionFilter.UNKNOWN_STATUS_CODE;
  }
  /*...*/
}
```

The module puts in `details` whatever helps the client app: the current version on a 412, the missing ids, and so on. Each such code has its own response DTO, `<Code>DetailsResponseDto`, and the filter's `DETAILS` table ties the code to it for the reference.

A 503 error and a 409 `IDEMPOTENCY_KEY_IN_FLIGHT` come with `Retry-After: 1`: the filter sets it, and the client app can repeat the request in a second.

What from errors doesn't reach the client app and what gets masked in the log is in [What stays inside](#what-stays-inside).

---

#### Pagination

**[:arrow_up: HTTP](#http)**

Lists take `page` and `limit` in the query (`PageQueryDto`) and answer like this:

```json
{ "page": 1, "limit": 20, "count": 20, "pageCount": 3, "total": 42, "data": [] }
```

A list without pages (roles, permission codes, queues, the tags of a product or an order) answers with `data` alone. By default `page=1` and `limit=20`. `page` goes up to 1000 and `limit` up to 100: a bigger value, zero, a negative or a fractional number is 400 `VALIDATION_FAILED`. The DTO checks the bounds, and the case fills in the defaults with `PaginationHelper.clampPageWindow`:

```ts
// libs/http/src/pagination/page.query.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsPositive, Max } from 'class-validator';

import { PaginationHelper } from '@acme-libs/toolkit';

import { IsOptionalField } from '../validation/is-optional-field.decorator';

export class PageQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: PaginationHelper.MAX_PAGE,
    default: PaginationHelper.DEFAULT_PAGE,
    example: 1,
  })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Max(PaginationHelper.MAX_PAGE)
  public page?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: PaginationHelper.MAX_LIMIT,
    default: PaginationHelper.DEFAULT_LIMIT,
    example: 20,
  })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Max(PaginationHelper.MAX_LIMIT)
  public limit?: number;
}
```

```ts
// libs/toolkit/src/pagination/pagination.helper.ts
import type { IPageWindowClampOptions } from './page-window-clamp.options';
import type { IPageWindow } from './page-window.interface';

export class PaginationHelper {
  public static readonly MAX_PAGE = 1000;
  public static readonly MAX_LIMIT = 100;
  public static readonly DEFAULT_PAGE = 1;
  public static readonly DEFAULT_LIMIT = 20;

  public static clampPageWindow(options: IPageWindowClampOptions): IPageWindow {
    const { query, limits = {} } = options;
    const { page: queryPage, limit: queryLimit } = query;
    const {
      defaultPage = PaginationHelper.DEFAULT_PAGE,
      defaultLimit = PaginationHelper.DEFAULT_LIMIT,
      maxLimit = PaginationHelper.MAX_LIMIT,
      maxPage = PaginationHelper.MAX_PAGE,
    } = limits;
    const flooredPage = Math.floor(queryPage ?? 0);
    const flooredLimit = Math.floor(queryLimit ?? 0);
    const page = flooredPage > 0 ? Math.min(flooredPage, maxPage) : defaultPage;
    const limit = flooredLimit > 0 ? Math.min(flooredLimit, maxLimit) : defaultLimit;
    const offset = (page - 1) * limit;

    return { page, limit, offset };
  }
  /*...*/
}
```

---

#### HTTP settings

**[:arrow_up: HTTP](#http)**

| Variable | Where | What it sets |
| --- | --- | --- |
| `PORT` | all apps | the port, `3000`, `3001` and `3002` in the examples |
| `API_PREFIX` | all apps | the prefix of every route, `api` in the examples |
| `HTTP_TRUSTED_PROXIES` | all apps | the proxies in front of the app whose `X-Forwarded-For` it trusts: addresses, subnets, `loopback`, `linklocal` or `uniquelocal`, comma-separated; empty in the examples, `loopback` in `.env.test` |
| `HTTP_CORS_ORIGINS` | all apps | comma-separated origins allowed by CORS; empty in the examples |
| `THROTTLE_TTL_MS` | all apps | the window of the default limit, `60000` in the examples |
| `THROTTLE_LIMIT` | all apps | how many requests to one route from one IP per window, `300` |

The `THROTTLE_AUTH_*` auth limit is in [Auth settings](#auth-settings). In `.env.test`, the limits are raised to 10000 and 100 so the e2e tests don't hit them.

---

#### How to return your own error

**[:arrow_up: HTTP](#http)**

1. In the module's domain, add an exception: a subclass of `DomainException` with a code from the module's code enum. The client app gets the enum member's value in `code`, not its name: `PRODUCT_VERSION_CONFLICT = 'VERSION_CONFLICT'` answers with the code `VERSION_CONFLICT`. The message is for a human, and `details` is for the client app.
2. In `presentation/filters`, write a filter that extends `DomainHttpExceptionFilter`, with `@Catch(<the module's base exception>)` and a `STATUS` table: which code answers with which HTTP status. `ProductHttpExceptionFilter` in [Domain model](#domain-model) is an example.
3. Put the filter on the controller with `@UseFilters` and describe the responses in OpenAPI with `@ApiErrorResponses({ filterStatus: <filter>.STATUS, filterDetails: <filter>.DETAILS, codes: [...] })`. For 400, the decorator adds `VALIDATION_FAILED` on its own. A code with `details` gets a DTO in `presentation/dto/responses` and a line in the filter's `DETAILS`. A route that hashes or checks a password also gets `@ApiOverloadResponse()`: it describes the 503 of a [full hash queue](#passwords).

If a code isn't in the filter's table, the exception goes to the global filter and becomes a 500.

**[:grey_question: Task index](#task-index)**

---

#### How to check HTTP

**[:arrow_up: HTTP](#http)**

With the [Posting collections](#the-http-collections) in `.http/` or curl (variables from [Requests with curl](#requests-with-curl)):

- `.http/staff-app/auth/login/empty-body.posting.yaml` returns 400 `VALIDATION_FAILED` with the `email` and `password` fields.

  ```bash
  curl -s -X POST "$ACME_STAFF/auth/login" \
    -H 'Content-Type: application/json' \
    -d '{}'
  ```

- `.http/staff-app/ledger/get-many/malformed-page.posting.yaml` is a 400 on a bad `page`.

  ```bash
  curl -s "$ACME_STAFF/ledger/entries?page=first" \
    -H "Authorization: Bearer $ACME_VIEWER_TOKEN"
  ```

**[:grey_question: Task index](#task-index)**

---

---

### Authorization

**[:arrow_up: Mechanisms](#mechanisms)**

`staff-app` and `customer-app` have their own users and their own tokens: staff log in to `staff-app`, customers to `customer-app`. The client app gets a JWT on login and sends it with every request in the `Authorization: Bearer <token>` header. Global guards check it, so every route that isn't explicitly open is closed. `processor-app` has no authorization: all it exposes is health.

1. [Users and tokens](#users-and-tokens)
2. [Authorization at startup](#authorization-at-startup)
3. [Authorization on a request](#authorization-on-a-request)
4. [Staff permissions](#staff-permissions)
5. [Login](#login)
6. [Customer registration](#customer-registration)
7. [Auth settings](#auth-settings)
8. [How to protect a route](#how-to-protect-a-route)
9. [How to check authorization](#how-to-check-authorization)

---

#### Users and tokens

**[:arrow_up: Authorization](#authorization)**

|  | `staff-app` | `customer-app` |
| --- | --- | --- |
| who | staff, the `staff_user` table | customers, the `customer` table |
| token audience | `staff` | `customer` |
| token lifetime | 12 hours in the examples | 7 days in the examples |
| permissions | roles and permissions, checked on every route | none: any logged-in customer |
| where they come from | an administrator creates them through `/api/access` | they register themselves |

The token holds only `sub` (the user id), `aud`, `iat` and `exp`: no roles, no permissions, no email. `aud` is the token's audience, meaning which app it was issued for: `staff` or `customer`, as in the table above. An app writes its own audience into a token and accepts only tokens with it, so one app's token doesn't pass in the other even if the secrets match. It's signed with HS256 and the app's own `JWT_SECRET`, and in production the apps' secrets differ too.

---

#### Authorization at startup

**[:arrow_up: Authorization](#authorization)**

The app's `AppSetupModule` wires `CredentialsModule.forRoot(<audience>)` from `libs/credentials`: it sets up JWT (the secret, HS256, the audience, the lifetime from `JWT_EXPIRES_IN`) and password hashing.

```ts
// apps/staff-app/src/app/setup/app-setup.module.ts
import type { DynamicModule } from '@nestjs/common';

import { AppSetupBaseModule } from '@acme-libs/app';
import { CredentialsModule } from '@acme-libs/credentials';
import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';

import { ConfigSetupModule } from './config/config-setup.module';
import { entities } from './entities';

export class AppSetupModule extends AppSetupBaseModule {
  public static forRoot(): DynamicModule {
    return AppSetupModule.setup({
      appName: AppNameEnum.STAFF_APP,
      config: ConfigSetupModule.forRoot(),
      entities,
      imports: [CredentialsModule.forRoot(AuthAudienceEnum.STAFF)],
    });
  }
}
```

The app's `global/auth` module imports the guard modules from `libs/auth`, and they register the guards globally: two in `staff-app`, `AuthJwtGuard` and `AuthPermissionGuard`, and one in `customer-app`, `AuthJwtGuard`. It also binds the `AUTH_USER_VALIDATOR_PORT` port that the guard uses to find the user by the token.

```ts
// apps/staff-app/src/global/auth/shell/auth-global.module.ts
import { Global, Module, type ClassProvider } from '@nestjs/common';

import { AuthJwtSetupModule, AuthPermissionSetupModule } from '@acme-libs/auth';
import { ApplicationProviderHelper } from '@acme-libs/observability';
import { AUTH_USER_VALIDATOR_PORT, type IAuthUserValidatorPort } from '@acme-libs/contracts/auth';
import { AuthCommonModule } from '@acme-staff/common/modules';

import { AuthGlobalFindCurrentUserCase } from '../application';
import {
  AuthGlobalCredentialsLibAdapter,
  AuthGlobalIdentityCommonAdapter,
} from '../infrastructure';
import { AUTH_GLOBAL_CREDENTIALS_PORT, AUTH_GLOBAL_IDENTITY_PORT } from '../outbound';
import { AuthGlobalFacade } from '../presentation';

@Global()
@Module({
  imports: [AuthJwtSetupModule, AuthPermissionSetupModule, AuthCommonModule],
  exports: [AUTH_USER_VALIDATOR_PORT],
  providers: [
    {
      provide: AUTH_USER_VALIDATOR_PORT,
      useClass: AuthGlobalFacade,
    } satisfies ClassProvider<IAuthUserValidatorPort>,
    ApplicationProviderHelper.create(AuthGlobalFindCurrentUserCase, [
      AUTH_GLOBAL_CREDENTIALS_PORT,
      AUTH_GLOBAL_IDENTITY_PORT,
    ]),
    AuthGlobalIdentityCommonAdapter.PROVIDER,
    AuthGlobalCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthGlobalModule {}
```

If `JWT_SECRET` is missing or shorter than 32 characters, the app doesn't start. With `NODE_ENV=production` it doesn't start with a secret from `.env.example` either: those are published with the template, and anyone could sign a token with them.

---

#### Authorization on a request

**[:arrow_up: Authorization](#authorization)**

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    A["request"] --> P{{"route @Public()?"}}
    P -- yes --> GO["handler"]
    P -- no --> U{{"Bearer token valid,<br/>user found<br/>and active?"}}
    U -- no --> E401["401"]
    U -- yes --> S{{"staff-app: has the<br/>@RequiresPermission<br/>permission?"}}
    S -- no --> E403["403"]
    S -- "yes, or none needed" --> GO
```

1. `AuthJwtGuard` checks whether the route is marked `@Public()`. If it is, it lets the request through without a token.
2. Otherwise it takes the token from `Authorization: Bearer ...`. No header or a scheme other than `Bearer`: 401.
3. It checks the token itself (more below). Anything wrong: 401.
4. It loads the user by `sub` from the database: in `staff-app`, an active staff user with their roles and permissions; in `customer-app`, an active customer. Not found or disabled: 401.
5. It puts the user on the request: `{ id, email, permissionCodes }`. In the controller the `@CurrentUser()` decorator gets it.
6. In `staff-app`, `AuthPermissionGuard` then looks at the route's `@RequiresPermission(...)`. If the user doesn't have the permission: 403 `Insufficient permissions`.

Steps 1–5 happen in `AuthJwtGuard`:

```ts
// libs/auth/src/jwt/auth-jwt.guard.ts
import { UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';

import { AuthMetadataKeyEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

import type { IAuthRequest } from './auth-request.interface';

export class AuthJwtGuard implements CanActivate {
  /*...*/
  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const metadataTargets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<Maybe<boolean>>(
      AuthMetadataKeyEnum.PUBLIC,
      metadataTargets,
    );

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<IAuthRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(/\s+/);

    if (scheme.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException();
    }

    const user = await this.validator.findCurrentUser({ token });

    if (!user) {
      throw new UnauthorizedException();
    }

    request.user = user;

    return true;
  }
}
```

A JWT is three parts separated by dots: `header.payload.signature`, each in base64url. The header says which algorithm signed the token (`{"alg":"HS256","typ":"JWT"}`), and the payload is `sub`, `aud`, `iat` and `exp`. Anyone can read the header and the payload, they aren't encrypted. What protects the token is the signature.

`JwtService.verifyAsync` from `@nestjs/jwt` in `libs/credentials` checks the token on four points:

- **Signature.** When it issues a token, the server computes an HMAC-SHA256 of `header.payload` with the `JWT_SECRET` secret and appends the result as the third part. When it checks a token, it computes it again and compares it with what came in. Only the server knows the secret, so the signature can't be forged: if even one character of the token changed (say, `sub`, to log in as someone else) or it was signed with another secret, the signatures won't match.
- **Algorithm.** The server accepts only `HS256` and looks at the header's `alg` field. Without that, an attacker could send a token with `"alg":"none"` and an empty signature, or with another algorithm, and try to get around the signature check.
- **Audience.** The `aud` field has to match the app's audience: `staff` in `staff-app`, `customer` in `customer-app`. That's how one app's token doesn't pass in the other, even if the secrets happen to match.
- **Expiry.** The `exp` field is when the token expires (`iat` plus `JWT_EXPIRES_IN`). If it has passed, the token isn't accepted.

Any failed check turns into `null`, and the guard answers 401 without saying what exactly is wrong. The algorithm and the audience are set where `CredentialsModule` registers JWT, and the check itself is in `CredentialsAccessTokenAdapter`:

```ts
// libs/credentials/src/shell/credentials.module.ts
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import type { DynamicModule } from '@nestjs/common';

import { AuthTokenAlgorithmEnum, type AuthAudienceEnum } from '@acme-libs/kernel';

export class CredentialsModule {
  /*...*/
  private static registerJwt(audience: AuthAudienceEnum): DynamicModule {
    return JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          algorithm: AuthTokenAlgorithmEnum.HS256,
          audience,
          expiresIn: config.getOrThrow<string>('JWT_EXPIRES_IN') as JwtSignOptions['expiresIn'],
        },
        verifyOptions: { algorithms: [AuthTokenAlgorithmEnum.HS256], audience },
      }),
    });
  }
}
```

```ts
// libs/credentials/src/infrastructure/access-token/credentials-access-token.adapter.ts
import type { Nullable } from '@acme-libs/toolkit';
import type { ICredentialsVerifyAccessTokenView } from '@acme-libs/contracts/credentials';

import type { ICredentialsAccessTokenPort } from '../../outbound';

export class CredentialsAccessTokenAdapter implements ICredentialsAccessTokenPort {
  /*...*/
  public async verify(token: string): Promise<Nullable<ICredentialsVerifyAccessTokenView>> {
    const claims = await this.jwtService
      .verifyAsync<ICredentialsVerifyAccessTokenView>(token)
      .catch(() => null);

    if (!claims) {
      return null;
    }

    const { sub } = claims;

    return { sub };
  }
}
```

The user is read from the database on every request, not from the token. So disabling a staff user or changing their roles takes effect right away, from the next request, without revoking tokens.

An administrator [disables and enables a staff user](#staff-permissions) through `/api/access`. There's no such route for customers: the `disabled` status is set in the `customer` table directly, and it also works from the next request. There's no logout route either: to log out, the client app forgets its token. That doesn't cancel the token, it stays valid until it expires.

---

#### Staff permissions

**[:arrow_up: Authorization](#authorization)**

Permissions are a fixed list in `PermissionCodeEnum` (`apps/staff-app/src/contracts/auth`); there's no separate permissions table:

| Permission        | What it covers                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `access:manage`   | roles and staff users, `/api/access`                                |
| `product:read`    | reading products and their tags                                     |
| `product:write`   | creating, updating and publishing products and replacing their tags |
| `product:archive` | archiving products                                                  |
| `product:restock` | reading the stock on hand and restocking                            |
| `order:read`      | reading orders                                                      |
| `order:write`     | replacing an order's tags                                           |
| `tag:read`        | reading tags                                                        |
| `tag:write`       | creating, updating and deleting tags                                |
| `ledger:read`     | the ledger                                                          |
| `queue:read`      | queues and failed jobs                                              |
| `queue:retry`     | returning a failed job                                              |
| `queue:delete`    | deleting a failed job                                               |

Notes (`/api/tools/notes`) don't need a permission of their own: any logged-in staff user can use them.

Permissions are given to roles, and roles to staff users: a staff user has every permission of every one of their roles. That's stored in `staff_role`, `staff_role_permissions` and `staff_user_roles`, and managed through `/api/access` with `access:manage`:

| Route                                       | What it does                             |
| ------------------------------------------- | ---------------------------------------- |
| `GET /api/access/permissions`               | every permission, sorted by code         |
| `GET /api/access/roles`                     | the roles with their permissions         |
| `POST /api/access/roles`                    | creates a role                           |
| `GET /api/access/roles/:roleId`             | one role                                 |
| `GET /api/access/roles/:roleId/permissions` | a role's permissions                     |
| `PUT /api/access/roles/:roleId/permissions` | replaces a role's permissions as a whole |
| `GET /api/access/users`                     | a page of staff users, newest first      |
| `POST /api/access/users`                    | creates a staff user                     |
| `GET /api/access/users/:userId`             | one staff user                           |
| `POST /api/access/users/:userId/disable`    | disables a staff user                    |
| `POST /api/access/users/:userId/enable`     | enables a staff user back                |
| `GET /api/access/users/:userId/roles`       | a staff user's roles                     |
| `PUT /api/access/users/:userId/roles`       | replaces a staff user's roles as a whole |

A role answers `{ id, name, description, permissionCodes, createdAt }`: `description` is `null` when it wasn't given, and the codes are sorted. The role's own row doesn't change after it's created, since replacing its permissions doesn't touch it, so a role has no `updatedAt`. A staff user answers `{ id, email, status, roleIds, createdAt, updatedAt }` with `roleIds` sorted by id. `updatedAt` moves when the status changes, not when the roles are replaced. Replacing a nested list answers what its `GET` answers: `{ data }` with the sorted permission codes, or with the roles as `{ id, name }` sorted by id.

The first administrator, who has `access:manage`, is created by the [`admin-create` script](#first-administrator), and the rest by that administrator through `/api/access`.

You can't take `access:manage` from yourself. If replacing a staff user's roles or a role's permissions would leave the author of the request without it, the answer is 409 `USER_OWN_ACCESS_LOST` for the roles or `ROLE_OWN_ACCESS_LOST` for the permissions, and nothing changes. If the author still has the permission through another role, the change goes through. Only a holder of `access:manage` can send such a request, so at least one holder is left after it. Both cases check this after writing, in the same transaction: they ask `AuthCommonModule` whether the author still manages access, and roll back if not. The check reads the author's rows with a [lock](#row-locks), so at least one active holder is left even when the last two administrators take the permission from each other at the same moment: only one of the two changes goes through.

A disabled staff user gets 401 on every request with a token and 403 `AUTH_USER_DISABLED` at [login](#login). Their roles stay as they were, so after enabling they have the same permissions, and a token that hasn't expired works again. Disabling a disabled user or enabling an active one gives the same 200 and changes nothing. You can't disable yourself: that's 409 `USER_SELF_DISABLE`, so the author of the request always stays active. Disabling checks the author the same way, in the same transaction: if another administrator has just disabled them or taken their `access:manage`, the answer is 409 `USER_OWN_ACCESS_LOST`. So the last two administrators can't disable each other at the same moment either.

---

#### Login

**[:arrow_up: Authorization](#authorization)**

`POST /api/auth/login` with `{ email, password }` exists in both apps. It's open (`@Public()`) and answers `{ accessToken }`.

- An unknown email and a wrong password give the same 401 `AUTH_INVALID_CREDENTIALS`, and you can't tell them apart by response time either (how that's done is in [Login doesn't reveal whether a user exists](#login-doesnt-reveal-whether-a-user-exists)).
- A disabled user with the right password gets 403 `AUTH_USER_DISABLED`.
- The email is trimmed before it's checked, the password is taken as sent.
- Every failure is logged as a warning, a successful login at `info`.

Login and registration are throttled harder than the other routes, and passwords are checked with slow argon2. That's [protection against brute force](#brute-force-protection).

`GET /api/auth/me` returns the current user by the token: `{ id, email, roles }` in `staff-app`, with `roles` as `{ id, name }` sorted by id, and `{ id, email }` in `customer-app`, the same schema as the answer of registration.

---

#### Customer registration

**[:arrow_up: Authorization](#authorization)**

`POST /api/auth/register` in `customer-app` is open and throttled the same way as login.

1. The email has to be well-formed and the password 12 to 256 characters, otherwise 400 `VALIDATION_FAILED`. The DTO takes these rules from `EmailValue` and `PasswordValue`, and the domain checks them once more with the same classes.
2. The password is hashed.
3. The customer is inserted into `customer` and reread in the same transaction. The email has a unique index, so a taken email gives 409 `AUTH_EMAIL_TAKEN`, even if two registrations came in at the same time. The column ignores case but not accents (`utf8mb4_0900_as_ci`), the same in `staff_user`: `josé@example.com` and `jose@example.com` are two addresses.
4. The response is 201 `{ id, email }` without a token: the customer then [logs in](#login) the regular way. A `customer-registered` entry goes to the ledger.

Staff users don't register this way: only an administrator creates them through `POST /api/access/users`.

---

#### Auth settings

**[:arrow_up: Authorization](#authorization)**

| Variable | Where | What it sets |
| --- | --- | --- |
| `JWT_SECRET` | `staff-app`, `customer-app` | the signing secret, 32+ characters, different per app |
| `JWT_EXPIRES_IN` | `staff-app`, `customer-app` | token lifetime, `12h` and `7d` in the examples |
| `AUTH_ARGON2_MEMORY_COST` | `staff-app`, `customer-app` | memory per hash, KiB, `19456` in the examples |
| `AUTH_ARGON2_TIME_COST` | `staff-app`, `customer-app` | number of passes, `2` in the examples |
| `AUTH_ARGON2_PARALLELISM` | `staff-app`, `customer-app` | threads per hash, `1` in the examples |
| `AUTH_ARGON2_MAX_CONCURRENCY` | `staff-app`, `customer-app` | how many hashes run at once, `4` in the examples |
| `AUTH_ARGON2_QUEUE_TIMEOUT_MS` | `staff-app`, `customer-app` | how long to wait in the hash queue before 503, `10000` in the examples |
| `THROTTLE_AUTH_LIMIT` | all apps | how many login and registration requests from one IP, `10`; `processor-app` has no such routes, but its schema requires the variable too |
| `THROTTLE_AUTH_TTL_MS` | all apps | within what window, `60000` in the examples |

---

#### How to protect a route

**[:arrow_up: Authorization](#authorization)**

- By default a route needs any valid token of its app. You don't need to add anything.
- To open a route to everyone, put `@Public()` on the method or the controller.
- To require a permission in `staff-app`, use `@RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.<PERMISSION>)`. The lib doesn't know the codes, so the type in angle brackets is what stops a wrong one from compiling. In `customer-app` this decorator does nothing: there's no permission guard there.
- A new permission: add it to `PermissionCodeEnum`, put it on the route and give it to the right roles through `PUT /api/access/roles/:roleId/permissions`.
- The current user in a controller: `@CurrentUser()`.

**[:grey_question: Task index](#task-index)**

---

#### How to check authorization

**[:arrow_up: Authorization](#authorization)**

The [Posting collections](#the-http-collections) in `.http/` sign the tokens of the seed users themselves (`scripts.py`), so you don't need to log in. To go through a real login, with the collections or curl (variables from [Requests with curl](#requests-with-curl)):

1. `.http/staff-app/auth/login/editor.posting.yaml` logs in the editor and saves the token to the `access_token` variable.

   ```bash
   curl -s -X POST "$ACME_STAFF/auth/login" \
     -H 'Content-Type: application/json' \
     -d '{"email":"editor@example.com","password":"editor-password-please-change"}'
   ```

2. `.http/staff-app/auth/me/token-from-the-login.posting.yaml` sends `GET /api/auth/me` with that token and gets the editor back.

   ```bash
   curl -s "$ACME_STAFF/auth/me" -H "Authorization: Bearer $ACME_EDITOR_TOKEN"
   ```

3. `.http/customer-app/auth/me/staff-audience.posting.yaml` sends a token with the `staff` audience to `customer-app`: 401.

   ```bash
   curl -s "$ACME_CUSTOMER/auth/me" \
     -H "Authorization: Bearer $ACME_EDITOR_TOKEN"
   ```

4. `.http/customer-app/auth/register/new-customer.posting.yaml` registers a customer: 201 without a token.

   ```bash
   curl -s -X POST "$ACME_CUSTOMER/auth/register" \
     -H 'Content-Type: application/json' \
     -d '{"email":"eve@example.com","password":"eve-password-please-change"}'
   ```

**[:grey_question: Task index](#task-index)**

---

---

### Database and transactions

**[:arrow_up: Mechanisms](#mechanisms)**

The database is MySQL, one for all three apps. We talk to it through TypeORM, and `nestjs-cls` keeps track of transactions: a repository joins the current transaction on its own, so you don't pass it around by hand.

1. [Where things live](#where-things-live)
2. [Database at startup](#database-at-startup)
3. [Database on a request](#database-on-a-request)
4. [Transactions](#transactions)
5. [After-commit hooks](#after-commit-hooks)
6. [Row locks](#row-locks)
7. [Row version](#row-version)
8. [Database settings](#database-settings)
9. [How to add a table](#how-to-add-a-table)
10. [How to see the SQL](#how-to-see-the-sql)

---

#### Where things live

**[:arrow_up: Database and transactions](#database-and-transactions)**

- `libs/database` has the TypeORM connection (`OrmModule`), the implementation of `ORM_PORT`, which modules get their repositories from, and `SnakeNamingStrategy`: a `createdAt` field in the code is a `created_at` column in the database.
- `libs/local-storage` implements `TRANSACTION_PORT` from `libs/contracts`, with the `run` and `afterCommit` methods, on top of `nestjs-cls`.
- Entities. Tables that several apps need (products, stock, orders, customers, the ledger, idempotency keys) live in `core/entities`. Tables of `staff-app` alone (staff users and roles, notes, tags) live in `apps/staff-app/src/common/entities`. Each app lists its entities in `app/setup/entities`, and TypeORM only knows about those.
- `migrations/` holds the schema. Entities don't create it: `synchronize` is off, and everything changes through [migrations](#migrations).

The transaction port, which cases take as is:

```ts
// libs/contracts/src/local-storage/ports/transaction.port.ts
import type { PortToken } from '@acme-libs/toolkit';

export interface ITransactionPort {
  run<T>(work: () => Promise<T>): Promise<T>;
  afterCommit(hook: () => void | Promise<void>): void;
}

export const TRANSACTION_PORT: PortToken<ITransactionPort> = Symbol('TRANSACTION_PORT');
```

---

#### Database at startup

**[:arrow_up: Database and transactions](#database-and-transactions)**

`AppSetupBaseModule` wires `OrmModule` from `libs/database` into every app. At startup TypeORM opens a connection pool to MySQL from `DATABASE_*`, with TLS if `DATABASE_SSL_CA` is set. All dates are written and read in UTC (`timezone: 'Z'`), and the charset is `utf8mb4`. Every date is a `TIMESTAMP(3)` column: it keeps milliseconds, so two changes within one second keep their order. If the database is unreachable, TypeORM tries to connect a few more times (up to 10 attempts, 3 seconds apart), and then the app crashes.

```ts
// libs/database/src/orm/shell/orm.module.ts
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DynamicModule } from '@nestjs/common';

export class OrmModule {
  /*...*/
  private static forRootAsync(entities: TypeOrmModuleOptions['entities']): DynamicModule {
    return TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        /*...*/
        return {
          entities,
          type: 'mysql',
          host,
          port,
          username,
          password,
          database,
          ssl,
          logging,
          synchronize: false,
          timezone: 'Z',
          charset: 'utf8mb4',
          namingStrategy,
          poolSize,
          extra: { queueLimit, allowPublicKeyRetrieval },
        };
      },
    });
  }
}
```

`LocalStorageTransactionalModule` from `libs/local-storage` wires the transaction plugin: `OrmModule` imports it together with the database connection. The module registers the transaction plugin with the TypeORM adapter in `nestjs-cls`, which keeps the current transaction in the request context, so each request sees its own. It also exposes the `TRANSACTION_PORT` port globally, through which cases open [transactions](#transactions) and attach [after-commit hooks](#after-commit-hooks).

```ts
// libs/local-storage/src/transactional/shell/local-storage-transactional.module.ts
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { DataSource } from 'typeorm';
import type { ClassProvider, DynamicModule } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT, type ITransactionPort } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';

import {
  LocalStorageTransactionalAfterCommitCase,
  LocalStorageTransactionalRunCase,
} from '../application';
import {
  LocalStorageTransactionalContextAdapter,
  LocalStorageTransactionalHostAdapter,
} from '../infrastructure';
import {
  LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
  LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
} from '../outbound';
import { LocalStorageTransactionalFacade } from '../presentation';

export class LocalStorageTransactionalModule {
  public static forRoot(): DynamicModule {
    const adapter = new TransactionalAdapterTypeOrm({ dataSourceToken: DataSource });
    const transactional = new ClsPluginTransactional({ adapter });

    return {
      module: LocalStorageTransactionalModule,
      global: true,
      imports: [ClsModule.registerPlugins([transactional])],
      exports: [TRANSACTION_PORT],
      providers: [
        {
          provide: TRANSACTION_PORT,
          useClass: LocalStorageTransactionalFacade,
        } satisfies ClassProvider<ITransactionPort>,
        ApplicationProviderHelper.create(LocalStorageTransactionalAfterCommitCase, [
          LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
          LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
        ]),
        ApplicationProviderHelper.create(LocalStorageTransactionalRunCase, [
          LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT,
          LOCAL_STORAGE_TRANSACTIONAL_HOST_PORT,
          LOGGER_PORT,
        ]),
        LocalStorageTransactionalContextAdapter.PROVIDER,
        LocalStorageTransactionalHostAdapter.PROVIDER,
      ],
    };
  }
}
```

`GET /api/health/ready` checks the database with `SELECT 1` and answers 503 if it didn't respond within a second.

---

#### Database on a request

**[:arrow_up: Database and transactions](#database-and-transactions)**

A module doesn't grab a TypeORM repository directly. Its repositories extend `<Module>PersistenceHost`, which gets tables through `ORM_PORT.getRepository(Entity)`. That method checks whether a transaction is open right now: if it is, it returns a repository inside it, if not, a regular one. So the same repository works both in a transaction and outside one, and the case doesn't need to pass anything along. Here's the product feature's host and the adapter behind `ORM_PORT`: `TransactionHost.tx` from `@nestjs-cls/transactional` gives the transaction's manager when one is open, and the regular one when it isn't.

```ts
// apps/staff-app/src/features/catalog/modules/product/infrastructure/persistence/host/product-persistence.host.ts
import { Inject } from '@nestjs/common';

import { ORM_PORT, type IHostedRepository, type IOrmPort } from '@acme-libs/contracts/database';
import { Product } from '@acme-core/entities';

import { ProductPersistenceBuilder } from '../builders/product-persistence.builder';

export abstract class ProductPersistenceHost {
  protected get productRepository(): IHostedRepository<Product> {
    return this.orm.getRepository(Product);
  }

  constructor(
    @Inject(ORM_PORT)
    protected readonly orm: IOrmPort,
  ) {}

  protected createProductBuilder(): ProductPersistenceBuilder {
    return new ProductPersistenceBuilder(this.productRepository.createQueryBuilder(Product.name));
  }
}
```

```ts
// libs/database/src/orm/infrastructure/host/orm-host.adapter.ts
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import type { EntityTarget, ObjectLiteral } from 'typeorm';

import type { IHostedRepository, IOrmPort } from '@acme-libs/contracts/database';

import { HostedRepository } from '../../../repository/hosted.repository';

export class OrmHostAdapter implements IOrmPort {
  /*...*/
  constructor(private readonly transactionHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  public getRepository<Entity extends ObjectLiteral>(
    entity: EntityTarget<Entity>,
  ): IHostedRepository<Entity> {
    const repository = this.transactionHost.tx.getRepository(entity);

    return new HostedRepository(repository.target, repository.manager, repository.queryRunner);
  }
}
```

Queries are built by builders (`infrastructure/persistence/builders`), subclasses of `SelectQueryBuilder` with methods like `forLockOne(productId)`. Builders live apart from repositories so they can be covered by unit tests without a database: a builder spec sets up a TypeORM `DataSource` without a connection and checks the SQL and parameters that `getQueryAndParameters()` returns. The repositories that run these queries are left out of coverage; e2e checks them on a real MySQL. A repository hands out aggregates, ready responses or records, never TypeORM entities, so the domain knows nothing about TypeORM. The tables that `<Module>PersistenceHost` gives a repository already have `insertOne` and `insertReturning` from `HostedRepository` in `libs/database`.

Here's a builder of the stock core module and its spec:

```ts
// core/modules/src/product-stock/infrastructure/persistence/builders/product-stock-core-persistence-product.builder.ts
import { SelectQueryBuilder } from 'typeorm';

import type { Product } from '@acme-core/entities';

export class ProductStockCorePersistenceProductBuilder extends SelectQueryBuilder<Product> {
  public forLockMany(productIds: readonly string[]): this {
    this.select([`${this.alias}.id`, `${this.alias}.sku`])
      .where(`${this.alias}.id IN (:...productIds)`, { productIds })
      .orderBy(`${this.alias}.id`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }
}
```

```ts
// core/modules/src/product-stock/infrastructure/persistence/builders/spec/product-stock-core-persistence-product.builder.spec.ts
import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { Product } from '@acme-core/entities';

import { ProductStockCorePersistenceProductBuilder } from '../product-stock-core-persistence-product.builder';

describe('ProductStockCorePersistenceProductBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<Product>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [Product],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(Product).createQueryBuilder(Product.name);
  });

  describe('forLockMany', () => {
    it('selects the id and sku of the given products in id order under an exclusive lock', () => {
      const builder = new ProductStockCorePersistenceProductBuilder(baseBuilder).forLockMany([
        '100',
        '101',
      ]);

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id`, `Product`.`sku` AS `Product_sku` FROM `product` `Product` WHERE `Product`.`id` IN (?, ?) ORDER BY `Product_id` ASC FOR UPDATE',
        ['100', '101'],
      ]);
    });
  });
});
```

---

#### Transactions

**[:arrow_up: Database and transactions](#database-and-transactions)**

A case opens a transaction with `TRANSACTION_PORT.run`. Everything the repositories do inside `run` is one transaction: throw an error and it all rolls back.

The `POST /api/orders` route in `customer-app` writes the order itself (`order`), its `order_product` rows, the stock movements (`product_stock`) and the response for the idempotency key in one transaction. If anything goes wrong at any step (a product isn't active, there isn't enough stock), it all rolls back and the [idempotency key](#when-the-request-fails) is released. The idempotency core module opens this transaction and runs the case's work inside it:

```ts
// core/modules/src/idempotency/application/cases/idempotency-core-run.case.ts
import type {
  IIdempotencyCoreRunCommand,
  IIdempotencyCoreRunView,
} from '@acme-core/contracts/idempotency';

export class IdempotencyCoreRunCase {
  /*...*/
  public async execute<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>> {
    /*...*/
    try {
      const response = await this.transaction.run(() => this.complete(claim, work));

      return { response, isReplayed: false };
    } catch (error) {
      await this.repository.delete(claim);
      /*...*/
      throw error;
    }
  }
  /*...*/
}
```

A nested `run` doesn't open a new transaction, it joins the one already open. For example, the stock core module calls `run` when it writes movements, and in an order this call joins the transaction the idempotency core module opened.

A write that answers with the row it wrote rereads the row in the same transaction: registering a customer or a staff user, creating a role, a product, a tag or a note, updating a tag, and updating, publishing or archiving a product, updating or resolving a note. After `INSERT` or `UPDATE` the row stays locked until the commit, so the reread sees this write and not a later one, and the response and a [ledger entry](#ledger-entries) built from the reread get this write's version.

The stock movement calls `run` too. An order and a restock call it inside the transaction of their key, and it joins that one. Without an outer transaction it opens its own, so locking the products, writing the movements and summing the stock still go in one transaction, and the `FOR UPDATE` locks hold until it commits.

A transaction changes one [aggregate](#domain-model). Two cases change several, each for its own reason:

- `OrderPlaceCase`: the order, the subtraction from stock and the response for the key are committed together. An order without its subtraction would sell units that aren't there, and without the stored response a retry would place a second order;
- `ProductStockAddCase`: the restock and the response for the key are committed together. Otherwise a retry would restock twice.

---

#### After-commit hooks

**[:arrow_up: Database and transactions](#database-and-transactions)**

`TRANSACTION_PORT.afterCommit(hook)` puts work off until the outer transaction commits. That's how [jobs get added to queues](#how-a-job-gets-into-a-queue) and [the cache gets invalidated](#invalidation-after-a-write): if the transaction rolls back, the hooks don't run, and nobody hears about a write that never happened.

- Hooks run one after another once the outermost transaction commits, even if they were registered in a nested `run`.
- A failed hook logs an error and doesn't fail the request: the write is already committed.
- `afterCommit` outside `run` throws, which guards against a hook that would never run.

These rules live in two cases of `libs/local-storage`:

```ts
// libs/local-storage/src/transactional/application/cases/local-storage-transactional-run.case.ts
export class LocalStorageTransactionalRunCase {
  /*...*/
  public async execute<T>(work: () => Promise<T>): Promise<T> {
    if (this.host.isActive()) {
      return await this.host.withTransaction(work);
    }

    return await this.context.run(() => this.runOutermost(work));
  }

  private async runOutermost<T>(work: () => Promise<T>): Promise<T> {
    const hooks: (() => void | Promise<void>)[] = [];

    this.context.setHooks(hooks);

    const workResult = await this.host.withTransaction(work);

    for (const hook of hooks) {
      await this.runHook(hook);
    }

    return workResult;
  }

  private async runHook(hook: () => void | Promise<void>): Promise<void> {
    try {
      await hook();
    } catch (error) {
      this.logger.error({ err: error }, 'After-commit hook failed');
    }
  }
}
```

```ts
// libs/local-storage/src/transactional/application/cases/local-storage-transactional-after-commit.case.ts
export class LocalStorageTransactionalAfterCommitCase {
  /*...*/
  public execute(hook: () => void | Promise<void>): void {
    const hooks = this.context.getHooks();

    if (!this.host.isActive() || !hooks) {
      throw new Error('afterCommit must be called inside TRANSACTION_PORT.run');
    }

    hooks.push(hook);
  }
}
```

Here's how it looks in the stock check of `processor-app`, where the product core module archives inside a transaction it didn't open:

```mermaid
sequenceDiagram
    participant C as processor-app case
    participant P as Product core module
    participant T as TRANSACTION_PORT
    participant DB as MySQL
    C->>T: run
    T->>DB: BEGIN
    C->>P: archive the product
    P->>T: run, joins the open one
    P->>DB: FOR UPDATE, UPDATE product
    P->>T: afterCommit: invalidate cache, ledger
    alt all went well
        T->>DB: COMMIT of the outer transaction
        T->>T: hooks one by one
    else error
        T->>DB: ROLLBACK
        Note over T: hooks don't run
    end
```

A hook is needed when the work after the commit is known to code other than the one that opened the transaction. That's how an order in `customer-app` works. The idempotency core module opens the transaction, and `OrderPlaceCase` and the stock core module (`ProductStockCoreSubtractCase`) work inside it. Only the stock core module knows that after a subtraction a stock check job has to go into the `acme:queue:product-stock-post-subtract` queue. So it registers the job through `afterCommit`, and the case doesn't need to know about that queue or that it has to wait for it:

```ts
// core/modules/src/product-stock/application/cases/product-stock-core-subtract.case.ts
import type { IProductStockCoreSubtractCommand } from '@acme-core/contracts/product-stock';

import type { IProductStockCorePostSubtractAnnounceCommand } from '../../outbound';

export class ProductStockCoreSubtractCase {
  /*...*/
  public async execute(command: IProductStockCoreSubtractCommand): Promise<void> {
    await this.transaction.run(() => this.subtract(command));
  }

  private async subtract(command: IProductStockCoreSubtractCommand): Promise<void> {
    /*...*/
    await this.repository.append(productStocks);

    this.transaction.afterCommit(() => this.announce({ productIds, actorType, actorId }));
  }

  private async announce(command: IProductStockCorePostSubtractAnnounceCommand): Promise<void> {
    await this.postSubtract.announce(command);
  }
}
```

`OrderPlaceCase` does the same with its own work: it registers `announce`, which puts the `order-placed` entry into the ledger and writes the log line. The hook of the stock core module was registered first, so the stock check job goes into its queue before the entry.

---

#### Row locks

**[:arrow_up: Database and transactions](#database-and-transactions)**

A lock is needed when a case first reads rows, makes a decision based on them and only then changes data. Between the read and the change another request can change the same data, and the decision ends up made on stale numbers. For example, two orders both see 1 unit in stock at the same time, both decide there's enough and both take it, and the stock goes negative.

To prevent that, the case reads the rows with a lock inside its transaction. MySQL holds the lock until the commit or rollback, and a second request that wants the same rows waits. There are two kinds:

- `FOR UPDATE` is exclusive. While someone holds it, nobody else can take `FOR UPDATE` or `FOR SHARE` on those rows or change them. A plain `SELECT` without a lock reads the rows as before and doesn't wait.
- `FOR SHARE` is shared. Several transactions can hold it at once, but nobody can change the row or take `FOR UPDATE` on it until the shared locks are released.

In the code the lock is set by a [builder](#database-on-a-request): `setLock('pessimistic_write')` gives `FOR UPDATE`, and `setLock('pessimistic_read')` gives `FOR SHARE`. For example, the stock core module locks the product rows with an exclusive lock:

```ts
// core/modules/src/product-stock/infrastructure/persistence/builders/product-stock-core-persistence-product.builder.ts
import { SelectQueryBuilder } from 'typeorm';

import type { Product } from '@acme-core/entities';

export class ProductStockCorePersistenceProductBuilder extends SelectQueryBuilder<Product> {
  public forLockMany(productIds: readonly string[]): this {
    this.select([`${this.alias}.id`, `${this.alias}.sku`])
      .where(`${this.alias}.id IN (:...productIds)`, { productIds })
      .orderBy(`${this.alias}.id`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }
}
```

It sums the stock of the same products under a shared lock:

```ts
// core/modules/src/product-stock/infrastructure/persistence/builders/product-stock-core-persistence.builder.ts
import { SelectQueryBuilder } from 'typeorm';

import type { ProductStock } from '@acme-core/entities';

export class ProductStockCorePersistenceBuilder extends SelectQueryBuilder<ProductStock> {
  public forSumProductStocks(productIds: readonly string[]): this {
    this.select(`${this.alias}.productId`, 'productId')
      .addSelect(`SUM(${this.alias}.quantity)`, 'quantity')
      .where(`${this.alias}.productId IN (:...productIds)`, { productIds })
      .groupBy(`${this.alias}.productId`)
      .setLock('pessimistic_read');

    return this;
  }
}
```

TypeORM builds these queries from the builders. It sends each query as one line, here they're split into parts. The product ids go to MySQL separately from the query text, in place of `?`:

```sql
SELECT `Product`.`id` AS `Product_id`,
  `Product`.`sku` AS `Product_sku`
FROM `product` `Product`
WHERE `Product`.`id` IN (?, ?)
ORDER BY `Product_id` ASC
FOR UPDATE;

SELECT `ProductStock`.`product_id` AS `productId`,
  SUM(`ProductStock`.`quantity`) AS `quantity`
FROM `product_stock` `ProductStock`
WHERE `ProductStock`.`product_id` IN (?, ?)
GROUP BY `ProductStock`.`product_id`
FOR SHARE;
```

| Where | What gets locked | Lock |
| --- | --- | --- |
| an order, a restock, publishing a product, the stock check | the product rows, in ascending id order | `FOR UPDATE` |
| the same, when summing the stock | the stock movements of those products | `FOR SHARE` |
| archiving a product | the product row | `FOR UPDATE` |
| replacing the tags of a product or order | the product or order row | `FOR UPDATE` |
| the same | the chosen tags | `FOR SHARE` |
| updating or deleting a tag | the tag row | `FOR UPDATE` |
| deleting a note | the note row | `FOR UPDATE` |
| replacing a staff user's roles | the staff user row | `FOR UPDATE` |
| replacing a role's permissions | the role row and its permissions | `FOR UPDATE` |
| disabling a staff user and both replacements, when checking the author | the author's row, their roles and the permissions of those roles | `FOR SHARE` |

**Stock.** Stock isn't stored anywhere: it's the sum of the `product_stock` rows, and every movement is a new row with `+n` or `-n`. So there's no "stock" to lock, and the product row in the `product` table plays the role of the lock. An order in `customer-app` goes like this:

1. The product core module takes `FOR UPDATE` on the `product` rows of all the order's products, in ascending id order, and answers which of them are on sale. A second order with any of these products waits here.
2. The order is inserted, and the stock core module takes the same rows, which this transaction already holds, and `SUM(quantity)` over the `product_stock` rows of these products with `FOR SHARE`.
3. A check that there's enough of everything. If not, an error and a rollback, the order included, and the locks are released.
4. A `-1` movement inserted for every unit, and the commit.

Locking the product row doesn't protect the `product_stock` rows themselves: it doesn't stop a new movement from being inserted, and the row a neighboring order will insert doesn't even exist yet. It protects the whole sequence "sum the stock → check → insert movements". While an order holds the product row, another order with this product can't start the same sequence: it waits at step 1 and sums the stock only after the first one commits. Without the lock, both orders would read a stock of 1, both would insert `-1`, and the stock would go negative. This only works as long as everyone who writes a product's movements takes that product's row first.

```mermaid
sequenceDiagram
    participant A as Order A
    participant DB as MySQL
    participant B as Order B
    A->>DB: FOR UPDATE on product 103
    B->>DB: FOR UPDATE on product 103
    Note over B,DB: waits until A is done
    A->>DB: stock 1, movement -1, COMMIT
    DB-->>B: lock taken
    B->>DB: stock 0
    B->>DB: ROLLBACK, 409 ORDER_STOCK_INSUFFICIENT
```

The second order waits for the first one to commit and counts the stock with its movements already in. A restock and publishing in `staff-app` and the stock check in `processor-app` take the same locks in the same order, so all four see each other.

**Lock order.** This is the most fragile part of working with the database: a mistake in the order doesn't show in tests where requests run one at a time, it only shows up under load. Products are locked in one query, in ascending id order (`forLockMany` in `ProductCorePersistenceBuilder` and `ProductStockCorePersistenceProductBuilder`). If one order took product 3 and then 5, and another took 5 and then 3, each would hold one row and wait for the other: that's a deadlock. With one shared order both start with 3, and the second one just waits for the first.

```mermaid
sequenceDiagram
    participant A as Transaction A
    participant DB as MySQL
    participant B as Transaction B
    A->>DB: FOR UPDATE on product 3
    B->>DB: FOR UPDATE on product 5
    A->>DB: FOR UPDATE on product 5
    Note over A,DB: A waits for B
    B->>DB: FOR UPDATE on product 3
    Note over DB: B waits for A: deadlock, MySQL rolls one back
```

The database itself doesn't freeze because of a deadlock: InnoDB finds the wait cycle right away and rolls back one of the transactions, and its request answers 500. But under load this means some orders fail at random, and every rolled-back transaction held locks and a connection for a while. It's worse when there's no cycle and a transaction just holds a lock for long: the others wait for it up to `innodb_lock_wait_timeout`, each holding its own connection. Once all `DATABASE_POOL_SIZE` [pool connections](#database-settings) are taken, the whole app stops, including requests that don't touch these products.

So with any new lock:

- several rows of one table are taken in one query with `ORDER BY id`, not one by one in a loop;
- if a transaction locks rows of different tables, the table order is the same everywhere: the product first, then what depends on it, like `product` → `product_stock` here and `product` → tags below;
- nothing slow happens between the lock and the commit (see the "When the wait is too long" paragraph below).

**Publishing and archiving.** The product core module takes `FOR UPDATE` on the product row, checks the version and the status and updates the row. Publishing also sums the stock under the same lock. Until the change commits, an order for that product waits on its own `FOR UPDATE`, and then sees the new status: an archived product is no longer on sale.

**Tags.** Replacing a product's tags locks the product itself (`FOR UPDATE`), so two replacements on one product go one after another, and the chosen tags with a shared lock (`FOR SHARE`). Deleting or renaming a tag takes `FOR UPDATE` on it, so it waits until the replacement commits, while replacements on different products with the same tag don't get in each other's way.

**Roles and permissions.** Replacing [a staff user's roles or a role's permissions](#staff-permissions) deletes the rows that are gone from the set and inserts the ones that were added. Without a lock, two replacements for one staff user would each count from the same old set, and what's left would be a mix of the two. So the first query of the transaction takes `FOR UPDATE` on the staff user or the role, and the second replacement waits for the first one to commit. What's left in the database is the whole set of the one that came last.

**The last administrator.** These replacements and disabling a staff user end with a check that the author is still active and still has `access:manage`. The check reads the author's rows with `FOR SHARE` through `assertManages` in `AuthCommonModule`: it waits for a change to these rows that isn't committed yet and sees its result. The guard reads permissions on every request with `findIdentity`, which takes no locks. When two administrators take access from each other at the same moment, each has changed the other's rows and waits to read their own. That's a deadlock: MySQL rolls one change back, its request answers 500, and the other one goes through. Here the deadlock does no harm: it's what keeps one administrator.

**When the wait is too long.** A lock is held until the end of the transaction, so between the lock and the commit there should be nothing that waits on others: network calls to Redis or external services, slow computations. They're usually fast, but if a service is overloaded or unreachable, the wait stretches to its timeout, and a slow computation is always slow, and all that time the locks and the connection are held. Such work goes before the transaction or after the commit. For example, customer registration computes the argon2 password hash, which is slow on purpose, before writing to the database. If MySQL still finds a deadlock, it rolls back one of the transactions, and if a wait takes longer than `innodb_lock_wait_timeout` (50 seconds by default), the wait fails. The template doesn't retry in that case: the request answers 500, and the client app can send it again.

---

#### Row version

**[:arrow_up: Database and transactions](#database-and-transactions)**

A lock makes others wait. For updates that rarely clash, it's cheaper not to wait and to check in the `UPDATE` itself that nobody changed the row. That's optimistic concurrency (OCC): products and notes have a `version` column, and every successful update bumps it by one.

The client app passes the version in the `If-Match` HTTP request header. Where it gets it from: every response with a product or a note (`GET`, create, the last update) has a `version` field, and the client app sends it back with the next update. In standard HTTP the pair works differently: the server sends a version tag in the `ETag` response header, and the client sends it back in `If-Match`. Here the version doesn't travel through `ETag`. Express puts a weak `ETag` (a hash of the response body) into responses on its own, but the app doesn't check it: in `If-Match` it expects the number from the `version` field, optionally in quotes, like `"2"`.

The version lives in the body, not in `ETag`, for three reasons. First, there's one `ETag` per response, and the product list returns many objects, each of which needs its version. The `version` field works the same for one object and for a list. Second, the version is part of the domain: `VersionedEntity` checks it, and the repository writes with a condition on it. A plain number goes along that path without conversions, while an `ETag` would have to be parsed out of a quoted string, with weak and strong tags to keep track of. Third, creation and every update return the object with its new version in the body, so the next update can go out right away without rereading the object. The cost is a departure from the standard: a generic HTTP client won't fill `If-Match` with the version on its own. The client apps here are your own, and the header format is described in the API reference. The header is optional, and in `staff-app` it's accepted by:

- for a product: `PATCH /api/catalog/products/:productId`, `POST .../publish` and `POST .../archive`;
- for a note: `PATCH /api/tools/notes/:noteId`, `POST .../resolve` and `DELETE /api/tools/notes/:noteId`.

[In the controller](#product-feature-walkthrough) the `@IfMatch()` decorator of `libs/http` reads the header and passes it to the case as `expectedVersion`: a number if the header came, `undefined` if it didn't.

An update of a product, `PATCH /api/catalog/products/:productId` in `staff-app`, goes differently depending on whether `If-Match` came. `ProductCoreWriteService.write` in the product core module runs it.

**With `If-Match`** the client app says it's updating a specific version, so its update can't be applied on top of a version it hasn't seen:

1. The service reads the product and compares its version with `If-Match`. If it doesn't match, you get 412 `VERSION_MISMATCH` with the current version in the response, and nothing is written to the database.
2. The aggregate applies the update. If nothing changed (the same name), the version doesn't grow, the `UPDATE` doesn't run, and the product is returned as is.
3. `UPDATE product SET ..., version = version + 1 WHERE id = ? AND version = <read>`. It's one atomic query: if someone changed the row between the read and the `UPDATE`, the `WHERE` doesn't find it and zero rows get updated. TypeORM adds `version + 1` itself, because the entity marks the column with `@VersionColumn`.
4. One row updated: the repository rereads the product in the same transaction, and the service returns it with the new version. Zero rows: another request changed the row first; no retry, 412 `VERSION_MISMATCH` right away with the current version.

**Without `If-Match`** the client app doesn't care which version it writes over, so the service resolves the conflict itself:

1. The service reads the product and remembers its version.
2. The aggregate applies the update. If nothing changed, it goes as above: no `UPDATE`.
3. The same `UPDATE ... WHERE id = ? AND version = <read>`.
4. One row updated: the repository rereads the product in the same transaction, and the service returns it with the new version.
5. Zero rows: the service starts again from step 1, rereading the product and applying the update to the fresh version. Up to 5 attempts in total. Every retry is logged at `info`, and once the attempts run out, a `warn` and 409 `VERSION_CONFLICT`.

Both variants are one piece of code: the service gets one attempt when `If-Match` came and `MAX_ATTEMPTS` when it didn't, and the repository writes with the version condition.

The `UPDATE` and the reread go in one transaction. The `UPDATE` holds the row lock until the commit, so the reread sees exactly this change. Without the transaction another request could change the product between the two queries, and the response and the [ledger entry](#ledger-entries) would get its version: `product-published` has the operation key `product-published:<id>:<version>`, so two publications could end up with one key, and the ledger would drop one of them.

```ts
// core/modules/src/product/application/services/product-core-write.service.ts
import { OccRetryHelper, type Nullable } from '@acme-libs/toolkit';
import {
  ProductCoreNotFoundException,
  ProductCoreVersionConflictException,
  ProductCoreVersionMismatchException,
} from '@acme-core/contracts/product';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreWriteCommand, IProductCoreWriteView } from '../types';

type Mutate = (product: ProductAggregate) => boolean | Promise<boolean>;
type Announce = (writeView: IProductCoreWriteView) => void | Promise<void>;

class ProductCoreWriteConflictError extends Error {
  /*...*/
}

export class ProductCoreWriteService {
  private static readonly MAX_ATTEMPTS = 5;
  /*...*/
  public async write(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    const { productId, expectedVersion } = command;

    return await OccRetryHelper.run(() => this.attempt(command, mutate, announce), {
      subject: 'Product',
      logger: this.logger,
      maxAttempts: expectedVersion === undefined ? ProductCoreWriteService.MAX_ATTEMPTS : 1,
      isConflict: (error): error is ProductCoreWriteConflictError =>
        error instanceof ProductCoreWriteConflictError,
      retryContext: (conflict) => ({ id: productId, version: conflict.currentVersion }),
      exhaustedContext: () => ({ id: productId }),
      onExhausted: ({ currentVersion }, attempts) => {
        if (expectedVersion !== undefined) {
          throw new ProductCoreVersionMismatchException(productId, currentVersion);
        }

        throw new ProductCoreVersionConflictException(productId, attempts, currentVersion);
      },
    });
  }
  /*...*/
  private async attempt(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    const { productId } = command;
    const readProduct = await this.repository.findOne(productId);
    const product = this.ensureExpected(command, readProduct);
    const writeView = await this.transaction.run(() => this.change(product, mutate, announce));

    if (writeView) {
      return writeView;
    }

    const currentProduct = await this.repository.findOne(productId);

    if (!currentProduct) {
      throw new ProductCoreNotFoundException(productId);
    }

    throw new ProductCoreWriteConflictError(currentProduct.version);
  }
  /*...*/
  private async change(
    product: ProductAggregate,
    mutate: Mutate,
    announce: Announce,
  ): Promise<Nullable<IProductCoreWriteView>> {
    const previous = product.toSnapshot();
    const isChanged = await mutate(product);

    if (!isChanged) {
      return { previous, product: previous, isChanged };
    }

    const storedProduct = await this.repository.update(product);

    if (!storedProduct) {
      return null;
    }

    const writeView = { previous, product: storedProduct.toSnapshot(), isChanged };

    this.transaction.afterCommit(() => announce(writeView));

    return writeView;
  }
  /*...*/
}
```

```ts
// core/modules/src/product/infrastructure/persistence/repositories/product-core.repository.ts
import type { Nullable } from '@acme-libs/toolkit';

import { ProductAggregate } from '../../../domain';
import type { IProductCoreRepositoryPort } from '../../../outbound';
import { ProductCorePersistenceHost } from '../host/product-core-persistence.host';

export class ProductCoreRepository
  extends ProductCorePersistenceHost
  implements IProductCoreRepositoryPort
{
  /*...*/
  public async update(product: ProductAggregate): Promise<Nullable<ProductAggregate>> {
    const { id, name, status, version } = product.toSnapshot();
    const updateResult = await this.productRepository.update({ id, version }, { name, status });

    return updateResult.affected === 1 ? await this.findOne(id) : null;
  }
}
```

`If-Match` takes the number as is or in quotes (`3` or `"3"`). An empty header counts as missing, and anything else, weak ETags like `W/"3"` included, gets 400 `IF_MATCH_INVALID`.

Notes work the same way through `NoteWriteService`, and a note's update writes its revision row in that transaction too.

**OCC and a lock together.** Publishing and archiving a product take `If-Match` too, but they don't catch a conflict by zero rows, they rule it out: `writeLocked` first takes `FOR UPDATE` on the row, then compares the version. While the lock is held the version can't change, so there are no retries and no 409 `VERSION_CONFLICT` there: a request without `If-Match` waits its turn and applies to the fresh version. These actions have to decide by the status and the stock, and those must not change before the commit. Deleting a note locks its row first too: after it there's nothing left to try again on.

---

#### Database settings

**[:arrow_up: Database and transactions](#database-and-transactions)**

| Variable | Where | What it sets |
| --- | --- | --- |
| `DATABASE_HOST`, `_PORT` | apps and migrations | the MySQL address |
| `DATABASE_USER`, `_PASSWORD` | apps and migrations | user and password |
| `DATABASE_NAME` | apps and migrations | the database name, `acme_db` in the examples |
| `DATABASE_SSL_CA` | apps and migrations | path to the CA for TLS; empty means no TLS. With TLS, `DATABASE_HOST` has to [match the certificate](#security-in-production) |
| `DATABASE_LOGGING` | apps | whether to log SQL, `false` in the examples |
| `DATABASE_POOL_SIZE` | apps | how many connections the pool has, `10` in the examples |
| `DATABASE_POOL_QUEUE_LIMIT` | apps | how many queries can wait for a free connection, `100` in the examples |

When every connection in the pool is busy, new queries wait in a queue. If that's full too (`DATABASE_POOL_QUEUE_LIMIT`), the query fails right away instead of hanging.

---

#### How to add a table

**[:arrow_up: Database and transactions](#database-and-transactions)**

1. Describe the entity: in `core/entities` if several apps need the table, or in `apps/staff-app/src/common/entities` if only `staff-app` does. Wrap the type of a `@ManyToOne` field in `Relation<>` from `typeorm`, for example `Relation<StaffUser>`: otherwise entities that import each other can crash the [build](#build) at startup.
2. Add the entity to `app/setup/entities` of every app that works with it.
3. Write a migration: `yarn migration:create Create<Name>Schema`, with the SQL by hand. A date is `TIMESTAMP(3)` there and `precision: 3` in the entity.
4. In the module, add a repository getter to `<Module>PersistenceHost`, a builder in `infrastructure/persistence/builders` and a method in the module's repository: the one for writes or the one for reads.
5. If the write touches several tables or rereads the row it wrote, take `TRANSACTION_PORT` in the case and do the writes inside `run`.

The `staff-app` e2e compares the schema after the migrations with the entities: forget a column in a migration and the test fails.

**[:grey_question: Task index](#task-index)**

---

#### How to see the SQL

**[:arrow_up: Database and transactions](#database-and-transactions)**

Set `DATABASE_LOGGING=true` in the app's env file, and TypeORM logs every query. Queries show up in Jaeger too: the `mysql2` auto-instrumentation records each one as a child [span](#traces) of the request, along with the transaction's `START TRANSACTION` and `COMMIT`.

**[:grey_question: Task index](#task-index)**

---

---

### Idempotency

**[:arrow_up: Mechanisms](#mechanisms)**

A client sent an order and the response never arrived: the network dropped or a timeout hit. The client doesn't know whether the order was created, so it sends it again. Without protection that would make two orders. Idempotency solves it like this: the client puts a key in the request, every retry with the same key gets the response of the first request, and the operation itself runs once.

The client doesn't have to guess whether something is a retry. The key is created and kept by the client app, such as a web frontend, a mobile app or another service that calls the API. The server doesn't issue the key, it only receives it in the `Idempotency-Key` header. The app creates the key once per user action (for example, when they hit "Place order") and keeps it along with that action until a final answer comes back. Every resend of the same action takes the key from there: an HTTP client retry after a timeout or a 5xx, a second click on the button, a send from a mobile app's offline queue after a restart. A new action gets a new key.

The main rule: the key is generated per operation, not per HTTP request. If you create a new key on every send, the server sees the retry as a new operation, and the protection doesn't work. A final answer is anything except a dropped connection, a timeout, a 5xx and 409 "the request is still running"; after it, the key isn't needed anymore.

So the key lives at the level of the user's intent, not the network call. A common mistake is to generate it inside the function that sends the request. Then the HTTP client's retries inside that function work, but a second click or a send after an app restart comes with a new key, and the order gets created twice. The key is created where the intent appears (checkout opened, button clicked) and passed into the send function along with the body.

1. [Where it's on](#where-its-on)
2. [How a request with a key goes](#how-a-request-with-a-key-goes)
3. [What retries get back](#what-retries-get-back)
4. [Body fingerprint](#body-fingerprint)
5. [When the request fails](#when-the-request-fails)
6. [Stuck and old keys](#stuck-and-old-keys)
7. [How to add idempotency to a route](#how-to-add-idempotency-to-a-route)
8. [How to check idempotency](#how-to-check-idempotency)

---

#### Where it's on

**[:arrow_up: Idempotency](#idempotency)**

The key is required on two routes that must not run twice:

| Route | App | Whose key |
| --- | --- | --- |
| `POST /api/orders` | `customer-app` | the customer's, `customer:<id>` |
| `POST /api/warehouse/product-stocks/:productId/add` | `staff-app` | the staff user's, `staff:<id>` |

The key comes in the `Idempotency-Key` HTTP header: any string up to 128 characters, compared byte for byte (`abc` and `ABC` are two keys), usually a UUID the client app generates for each operation. If the header is missing, you get 400 `IDEMPOTENCY_KEY_REQUIRED`; if it's longer than 128 characters, 400 `IDEMPOTENCY_KEY_INVALID`.

A key lives in the scope of its user: `customer:101` and `customer:102` can send the same key, and those will be two different orders. You can't get someone else's response with your key.

Everything is stored in the `idempotency_key` table in MySQL, and the logic lives in the `core/modules/src/idempotency` core module. A case calls one method of it, `IDEMPOTENCY_CORE_PORT.run`, and passes who is calling, the key, the body and the work to do once.

---

#### How a request with a key goes

**[:arrow_up: Idempotency](#idempotency)**

Take an order:

1. **Claiming the key.** The core module inserts a new row into the `idempotency_key` table, one row per key. It has:
   - `scope` and `idempotency_key`: the scope and the key itself, for example `customer:101` and `5f0c6a2e-…`;
   - `request_fingerprint`: the body fingerprint, a SHA-256 of the operation's content. It later tells whether the same request came with this key or a different one (more in [Body fingerprint](#body-fingerprint));
   - `status`: `in_flight` while the operation runs, `completed` once it's done;
   - `response_body`: the operation's response, empty until it's done. It's a `MEDIUMTEXT` (up to 16 MB), so even an order of 100 units with long names fits.

   The "scope + key" pair has a unique index, so out of two simultaneous inserts only one goes through. The insert happens separately, before the order's transaction, and commits right away, so every parallel request sees it. The core module keeps the id of the inserted row: by it, it later completes or releases exactly this row.

2. **The insert went through**: the key is ours. The core module opens a transaction, runs the case's work in it, which writes the order, and in the same transaction moves its row (by id, and only while it's `in_flight`) to `completed` and stores the response in `response_body`. The order and the stored response commit together: there's never an order without a response or a response without an order. If no row is updated, the key isn't this request's anymore (more in [Stuck and old keys](#stuck-and-old-keys)): the core module throws, and the order rolls back.
3. **The insert hit the unique index**: the key already exists. The core module reads that key's row and decides what to answer (below).

After the commit, as usual, an `order-placed` entry goes to the [ledger](#ledger-entries). `OrderPlaceCase` only passes its work to `run`, and the core module does the rest:

```ts
// apps/customer-app/src/features/order/application/cases/order-place.case.ts
import { ActorTypeEnum } from '@acme-core/domain/actor';

import type { IOrderView } from '../../outbound';
import type { IOrderPlaceCommand } from '../types';

export class OrderPlaceCase {
  /*...*/
  public async execute(command: IOrderPlaceCommand): Promise<IOrderView> {
    const { customerId, productIds, idempotencyKey } = command;
    const { response, isReplayed } = await this.idempotency.run(
      {
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: customerId,
        key: idempotencyKey,
        body: { productIds },
      },
      () => this.place(command),
    );

    if (isReplayed) {
      this.logger.info({ idempotencyKey }, 'Order placement replayed from the idempotency store');
    }

    return response;
  }
  /*...*/
}
```

```ts
// core/modules/src/idempotency/application/cases/idempotency-core-run.case.ts
import { IdempotencyKeyAggregate } from '../../domain';

export class IdempotencyCoreRunCase {
  /*...*/
  private async complete<TResponse extends object>(
    claim: IdempotencyKeyAggregate,
    work: () => Promise<TResponse>,
  ): Promise<TResponse> {
    const response = await work();

    claim.complete(response);

    const completedKey = await this.repository.update(claim);

    if (!completedKey) {
      const { scope, key } = claim.toSnapshot();

      throw new Error(
        `Idempotency key ${key} of ${scope} is no longer claimed by this request: the work is rolled back`,
      );
    }

    return response;
  }
  /*...*/
}
```

Here's how the first request and a retry with the same key part ways, when the retry comes while the first is still running and after it:

```mermaid
sequenceDiagram
    participant R1 as First request
    participant DB as MySQL
    participant R2 as Retry
    R1->>DB: INSERT the key, in_flight, COMMIT
    R2->>DB: INSERT the key
    DB-->>R2: duplicate on the unique index
    R2->>DB: SELECT the key row
    DB-->>R2: in_flight
    Note over R2: 409 IDEMPOTENCY_KEY_IN_FLIGHT
    R1->>DB: BEGIN, order, key to completed with response, COMMIT
    R2->>DB: INSERT again, duplicate, SELECT
    DB-->>R2: completed, the first response
    Note over R2: same response, no second order
```

---

#### What retries get back

**[:arrow_up: Idempotency](#idempotency)**

If the key already existed, the answer depends on its row in `idempotency_key`: on `status` and on whether the stored fingerprint matches the fingerprint of the new request.

| `status` | Fingerprint | Answer | What it means |
| --- | --- | --- | --- |
| `completed` | matches | the first request's stored response, the same code | a retry: the operation already ran |
| `in_flight` | matches | 409 `IDEMPOTENCY_KEY_IN_FLIGHT` with `Retry-After: 1` | the first request is still running, retry later |
| any | doesn't match | 422 `IDEMPOTENCY_KEY_REUSED` | the key was already spent on another operation |

The core module compares the fingerprints first and only then looks at `status`, so 422 comes back both while the first request is still running and after it's done. In practice that happens when:

- the client app creates a key less often than per action, say one per cart or session, and after editing the cart sends a different order with the old key;
- the body changed in the retry: a different `quantity` in a restock, a different product in the URL (`/product-stocks/101/add` and `/product-stocks/102/add` with one key), a different set of `productIds`;
- the order of array elements changed in the retry: `["100", "101"]` and `["101", "100"]` give different fingerprints.

You don't get 422 if another user sent the key (they have their own scope), if the first request [failed](#when-the-request-fails) and released the key, or if the [purge](#stuck-and-old-keys) already deleted the key: then the request runs as a new one.

A retry touches neither the database nor the queues: the order isn't created again, no stock is taken, nothing goes to the ledger. The case just returns the stored response and logs that the request was replayed.

---

#### Body fingerprint

**[:arrow_up: Idempotency](#idempotency)**

The key is tied to the content of the request. When claiming, the core module computes a SHA-256 of the operation's body (`{ productIds }` for an order, `{ productId, quantity }` for a restock) and puts it in the key's row. Object keys are sorted before hashing, so the order of fields in the JSON doesn't matter, but the order of array elements does.

This protects against a client app mistake: if it sends a different order with the same key by mistake, it gets 422, not the response about the first order as if the second one went through.

---

#### When the request fails

**[:arrow_up: Idempotency](#idempotency)**

If the operation throws (not enough stock, the product isn't active, the database is down), the transaction rolls back and the core module deletes its row (by id) while it's still `in_flight`. The key is released, and the client app can retry with the same key: it runs again, like the first time. Only successful responses are stored.

---

#### Stuck and old keys

**[:arrow_up: Idempotency](#idempotency)**

The whole life of a key row:

```mermaid
stateDiagram-v2
    [*] --> in_flight: key claimed
    in_flight --> completed: operation commits<br/>with the response
    in_flight --> [*]: operation failed,<br/>the row is deleted
    in_flight --> [*]: purge: stuck<br/>past the timeout
    completed --> [*]: purge: older than<br/>the key lifetime
```

If the process dies between claiming the key and the commit, the row stays `in_flight`, and every retry would get 409. `processor-app` purges such keys [every 5 minutes](#scheduled-jobs):

- `in_flight` keys older than `IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES` (5 minutes in the examples): their holder isn't coming back, and a retry after the purge runs again;
- all keys older than `IDEMPOTENCY_KEY_TTL_HOURS` (24 hours in the examples): a client app doesn't retry a request that old.

Once deleted, the key can be used again, and a request with it runs as a new one. So the key protects against retries for a day, not forever.

The `in_flight` timeout should be longer than the slowest operation with a key, lock waits included. Otherwise the purge deletes the key of a live request, and that request can't finish: the core module finds no `in_flight` row with its id and throws, the transaction rolls back, and the client app gets 500. The operation doesn't run twice. If a retry claimed the key again in the meantime, its row has another id, and the slow request neither completes nor deletes it.

---

#### How to add idempotency to a route

**[:arrow_up: Idempotency](#idempotency)**

1. In the controller, read the key with the `@IdempotencyKey()` decorator of `libs/http` and add `@ApiIdempotencyKeyHeader()` for OpenAPI.
2. In the case, take `IDEMPOTENCY_CORE_PORT` and wrap the work in `run`, the way [`OrderPlaceCase`](#how-a-request-with-a-key-goes) does: who is calling (`actorType` and `actorId`), the key, the body and a function with the work. `run` opens the transaction, stores the response and releases the key on an error itself. Import `IdempotencyCoreModule` into the feature's `shell` module.
3. In the module's filter, map the core module's `IDEMPOTENCY_KEY_IN_FLIGHT` to 409 and `IDEMPOTENCY_KEY_REUSED` to 422, the way `OrderHttpExceptionFilter` does.
4. Put into `body` what defines the operation, not the whole request body as is: service fields would turn a retry with the same meaning into "a different request".

**[:grey_question: Task index](#task-index)**

---

#### How to check idempotency

**[:arrow_up: Idempotency](#idempotency)**

With the [Posting collections](#the-http-collections) in `.http/` or curl (variables from [Requests with curl](#requests-with-curl)):

1. Send `.http/customer-app/order/place/two-units.posting.yaml`: the order is created, 201.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: idem-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100","100"]}'
   ```

2. Send it again unchanged: the same response, the same order id, no second order.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: idem-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100","100"]}'
   ```

3. Change `productIds` in the body but keep `Idempotency-Key`: 422 `IDEMPOTENCY_KEY_REUSED`.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: idem-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100"]}'
   ```

4. Change `Idempotency-Key`: that's a new order now.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: idem-order-2' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100"]}'
   ```

For a restock, `.http/staff-app/warehouse/product-stock/add/sold-out-product.posting.yaml` or curl does the same:

```bash
curl -s -X POST "$ACME_STAFF/warehouse/product-stocks/106/add" \
  -H "Authorization: Bearer $ACME_EDITOR_TOKEN" \
  -H 'Idempotency-Key: idem-restock-1' \
  -H 'Content-Type: application/json' \
  -d '{"quantity":5}'
```

**[:grey_question: Task index](#task-index)**

---

---

### Caching

**[:arrow_up: Mechanisms](#mechanisms)**

The cache lives in Redis, and all three apps share one Redis. The scheme is simple (cache-aside): look for the value in Redis, and if it isn't there, compute it and store it with a TTL. When a write makes the value stale, it just gets deleted. Right now one thing is cached: the product catalog, `GET /api/catalog/products` in `customer-app`. `staff-app` and `processor-app` invalidate it when they change products.

1. [What the cache is made of](#what-the-cache-is-made-of)
2. [Cache at startup](#cache-at-startup)
3. [Cache on a request](#cache-on-a-request)
4. [Invalidation after a write](#invalidation-after-a-write)
5. [When Redis is down](#when-redis-is-down)
6. [Cache traces](#cache-traces)
7. [Cache settings](#cache-settings)
8. [How to add your own cache](#how-to-add-your-own-cache)
9. [How to check the cache](#how-to-check-the-cache)

---

#### What the cache is made of

**[:arrow_up: Caching](#caching)**

- `libs/cache` is the library itself. It provides `CACHE_PORT` with three methods: `wrap` (take it from the cache, or compute and store it), `get` (just take it) and `delByPrefix` (delete every key with a prefix).
- `libs/contracts/src/cache` holds `CACHE_PORT`.
- `core/contracts/src/product` holds the catalog's keys, `PRODUCT_CORE_CATALOG_CACHE_KEYS`. They live in a shared contract because one app stores them and another one deletes them.
- Module ports. Modules don't touch `CACHE_PORT` directly: each one has its own port (`CATALOG_CACHE_PORT` in the `customer-app` catalog, `PRODUCT_CORE_CATALOG_CACHE_PORT` in the product core module), and an adapter in `infrastructure/cache` builds the key and calls `CACHE_PORT`.

Keys look like this: `acme:catalog:v2:page:<page>:limit:<limit>`. The shared prefix lets one `delByPrefix('acme:catalog:v2:')` delete every page of the catalog. The keys are built in one file:

```ts
// core/contracts/src/product/keys/product-core-catalog-cache-keys.ts
const ROOT = 'acme:catalog';
const VERSION = 'v2';

export const PRODUCT_CORE_CATALOG_CACHE_KEYS = {
  prefix: (): string => `${ROOT}:${VERSION}:`,
  page: (page: number, limit: number): string =>
    `${PRODUCT_CORE_CATALOG_CACHE_KEYS.prefix()}page:${page}:limit:${limit}`,
};
```

The `v2` is there for when the format of the value changes (say, a product gets a new field). Then you change `VERSION` in this file to `v3` by hand, and the new code reads and writes only `acme:catalog:v3:...` keys. Nobody deletes the old `v2` entries: they're just never read again and expire on their TTL. It also saves you during a rollout: while old copies are still running, they read their `v2` and new ones read their `v3`, so nobody gets a value in the wrong format.

---

#### Cache at startup

**[:arrow_up: Caching](#caching)**

The cache is wired in `AppSetupBaseModule`, so all three apps have it. At startup an ioredis client gets created: the address and password come from `REDIS_*`, TLS from `REDIS_TLS_CA` and the per-command timeout from `REDIS_COMMAND_TIMEOUT_MS`. The client starts connecting right away, but the app doesn't wait for it: if Redis isn't up yet, the app starts anyway, and the client logs a warning and reconnects by itself. `enableOfflineQueue: false` makes commands fail right away while there's no connection, instead of piling up and waiting for it:

```ts
// libs/config/src/redis/redis-config.helper.ts
import type { ConfigService } from '@nestjs/config';

import type { IRedisFailFastConnection } from './redis-fail-fast-connection.interface';

export class RedisConfigHelper {
  /*...*/
  public static failFast(config: ConfigService): IRedisFailFastConnection {
    const connection = RedisConfigHelper.connection(config);
    const commandTimeout = config.getOrThrow<number>('REDIS_COMMAND_TIMEOUT_MS');

    return { ...connection, enableOfflineQueue: false, commandTimeout };
  }
}
```

```ts
// libs/cache/src/infrastructure/client/cache-redis-client.provider.ts
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { PinoLogger } from 'nestjs-pino';

import { RedisConfigHelper } from '@acme-libs/config';

export class CacheRedisClientProvider {
  /*...*/
  private static create(config: ConfigService, logger: PinoLogger): Redis {
    const options = RedisConfigHelper.failFast(config);
    const redis = new Redis(options);

    logger.setContext(CacheRedisClientProvider.name);
    redis.on('error', (error: Error) => {
      logger.warn({ err: error }, 'Redis connection error, commands fail until it reconnects');
    });

    return redis;
  }
}
```

If any `REDIS_*` is missing (and `CACHE_TTL_MS_DEFAULT` in `customer-app`), the app stops at startup with a validation error.

The tracer has to load before ioredis, otherwise Redis commands don't show up in traces. That's why the first line of [`main.ts`](#observability-at-startup) is `import '@acme-libs/observability/tracer/tracer-start'`.

On shutdown the app [closes its Redis connection](#stopping-an-app).

---

#### Cache on a request

**[:arrow_up: Caching](#caching)**

What happens on `GET /api/catalog/products?page=1&limit=2` in `customer-app`:

1. `CatalogGetProductsCase` [fixes up](#pagination) `page` and `limit` (at most 1000 and 100, 1 and 20 by default) and hands the cache port a `compute` function: it calls the case's private method `listPage`, which reads the page from the database through the repository. The case doesn't call `compute` itself. `CacheWrapCase` from `libs/cache` calls it inside `wrap`, and only on a miss: in the same process, inside the [span](#traces) `cache.wrap` of the request that missed the key first. The case knows nothing about keys, hits or the TTL.
2. `CatalogCacheAdapter` builds the key `acme:catalog:v2:page:1:limit:2` and calls `CACHE_PORT.wrap`.
3. `wrap` looks the key up in Redis. If it's there, it returns it and the database isn't read. If not, it calls `compute` and stores the result with the TTL. An empty result (`null` or `undefined`) doesn't go into the cache.

The case and the adapter:

```ts
// apps/customer-app/src/features/catalog/application/cases/catalog-get-products.case.ts
import { PaginationHelper, type IPage, type IPageWindow } from '@acme-libs/toolkit';

import type { ICatalogProductView } from '../../outbound';
import type { ICatalogGetProductsCommand } from '../types';

export class CatalogGetProductsCase {
  /*...*/
  public async execute(command: ICatalogGetProductsCommand): Promise<IPage<ICatalogProductView>> {
    const pageWindow = PaginationHelper.clampPageWindow({ query: command });
    const { page, limit } = pageWindow;

    return await this.cache.read({ page, limit, compute: () => this.listPage(pageWindow) });
  }

  private async listPage(pageWindow: IPageWindow): Promise<IPage<ICatalogProductView>> {
    const { page, limit, offset } = pageWindow;
    const [data, total] = await this.readRepository.list({ limit, offset });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
```

```ts
// apps/customer-app/src/features/catalog/infrastructure/cache/catalog-cache.adapter.ts
import { PRODUCT_CORE_CATALOG_CACHE_KEYS } from '@acme-core/contracts/product';
import type { IPage } from '@acme-libs/toolkit';

import type {
  ICatalogCachePort,
  ICatalogCacheReadCommand,
  ICatalogProductView,
} from '../../outbound';

export class CatalogCacheAdapter implements ICatalogCachePort {
  /*...*/
  public async read(command: ICatalogCacheReadCommand): Promise<IPage<ICatalogProductView>> {
    const { page, limit, compute } = command;
    const { ttlMs } = this;
    const key = PRODUCT_CORE_CATALOG_CACHE_KEYS.page(page, limit);

    return await this.cache.wrap({ key, ttlMs, compute });
  }
}
```

Since `page` and `limit` get fixed up before the key is built, `limit=500` and `limit=100` land on the same key, `...:limit:100`.

If several requests hit the same key at once and the cache is empty, the database is read once and the other requests wait for the result. Here's how: `CacheWrapCase` has an `inFlight` field.

```ts
// libs/cache/src/application/cases/cache-wrap.case.ts
export class CacheWrapCase {
  private readonly inFlight = new Map<string, Promise<unknown>>();
  /*...*/
}
```

Under a cache key, `inFlight` holds the promise of the work currently fetching the value: the Redis read, `compute` on a miss, and writing the result to Redis. The first request doesn't find the key in `inFlight`: `wrap` starts that work and puts its promise in `inFlight`. The next requests with the same key find that promise and just wait for it. Once the promise settles (resolved or rejected), `wrap` removes the key from `inFlight`, and the next request goes to Redis again. Since `inFlight` lives in process memory, this only works within one copy: two copies each hit the database once.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    W["wrap: key and compute"] --> M{{"key already being<br/>computed in this process?"}}
    M -- yes --> WAIT["waits for the same promise"]
    M -- no --> R{{"key in Redis?"}}
    R -- yes --> HIT["returns from the cache"]
    R -- no --> C["compute: database read"]
    C --> E{{"result empty?"}}
    E -- no --> SET["stores in Redis with the TTL"]
    SET --> RET["returns the result"]
    E -- yes --> RET
```

Values are stored as JSON, so anything JSON can't handle comes back from the cache differently: a `Date` comes back as a string, a `Map` as an empty object.

The cache is also hit by `GET /api/health/ready`: it reads the key `acme:health:probe` and answers 503 if Redis didn't respond within a second or returned an error. Nothing is stored under that key and nobody writes it: the probe gets an empty answer, and that's fine. All that matters is that Redis answered and how fast: the response time goes into the probe's response as `latencyMs`.

---

#### Invalidation after a write

**[:arrow_up: Caching](#caching)**

The catalog is read in `customer-app` but changed in other apps, so they're the ones that invalidate it, through the shared Redis and the shared prefix from `PRODUCT_CORE_CATALOG_CACHE_KEYS`:

| What changes | Where | When it's invalidated |
| --- | --- | --- |
| updating, publishing and archiving a product | the `product` core module (`staff-app`) | after the commit |
| archiving by stock, after an order or on a schedule | the `product` core module (`processor-app`) | after the commit |

Every page goes at once, not just the changed ones: one write can shift products across all pages and change the `total` of each. If the write fails or changes nothing, the cache is left alone.

Invalidation runs through the same chain from anywhere. The hook calls `invalidate()` on the catalog cache port, the adapter takes the prefix `PRODUCT_CORE_CATALOG_CACHE_KEYS.prefix()`, which is `acme:catalog:v2:`, and calls `CACHE_PORT.delByPrefix`. From there `libs/cache` takes over:

1. `CacheDelByPrefixCase` opens a [span](#traces) `cache.delByPrefix` with the `cache.prefix` attribute and passes the prefix to `CacheStoreAdapter.unlinkByPrefix`.
2. The adapter walks the Redis keys with a cursor-based `SCAN`. The first call goes with cursor `0`, each call passes `MATCH acme:catalog:v2:*` and `COUNT 100` and gets back the next cursor and a batch of matching keys.
3. The adapter deletes each non-empty batch with a single `UNLINK`.
4. The walk repeats until Redis returns cursor `0`. The number of deleted keys adds up and goes into the span attribute `cache.keys_unlinked`.
5. If any command fails, the case logs the warning `Cache invalidation failed, entries expire on TTL`, sets `cache.error=unlink` on the span and returns 0. The request doesn't fail, same as with the other failures covered in [When Redis is down](#when-redis-is-down).

The walk in `CacheStoreAdapter`:

```ts
// libs/cache/src/infrastructure/store/cache-store.adapter.ts
import type { OnApplicationShutdown } from '@nestjs/common';

import type { ICacheStorePort } from '../../outbound';

export class CacheStoreAdapter implements ICacheStorePort, OnApplicationShutdown {
  /*...*/
  private static readonly SCAN_BATCH_SIZE = 100;
  /*...*/
  public async unlinkByPrefix(prefix: string): Promise<number> {
    let cursor = '0';
    let unlinked = 0;

    do {
      const [next, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        `${prefix}*`,
        'COUNT',
        CacheStoreAdapter.SCAN_BATCH_SIZE,
      );

      cursor = next;

      if (keys.length > 0) {
        unlinked += await this.redis.unlink(...keys);
      }
    } while (cursor !== '0');

    return unlinked;
  }
  /*...*/
}
```

Why not `KEYS acme:catalog:v2:*` and `DEL`? Redis runs commands one at a time, and `KEYS` walks the whole database in one call: while it runs, every other command waits, including the BullMQ queues on the same Redis. `SCAN` does the same walk in short steps, and Redis serves others between them. `COUNT` sets roughly how many keys to look at per step, not how many to return: `MATCH` filters what was already looked at, so a step can return an empty batch, and the whole walk goes over every key in the database, not just the catalog. Unlike `DEL`, `UNLINK` removes the keys right away and frees the values' memory in the background, without holding up other commands.

A key that shows up during the walk may not be returned by `SCAN`. Such a page stays in the cache until its TTL runs out.

A stale page can still slip through: if it was read right before the write, it can land in the cache after the invalidation. Then it lives until its TTL runs out, so the TTL is the most the catalog can lag behind.

---

#### When Redis is down

**[:arrow_up: Caching](#caching)**

Requests don't fail because of it:

- the read failed: the value is computed from the database and returned, without being cached;
- the store failed: the value still goes to the client app;
- the invalidation failed: the product write goes through, and the old pages live until their TTL.

Each of these gets logged as a warning. While Redis is unreachable, commands [fail right away](#cache-at-startup) instead of waiting for a reconnect, so a request only gets a few milliseconds slower. `REDIS_COMMAND_TIMEOUT_MS` is for another case: Redis is connected but not answering.

---

#### Cache traces

**[:arrow_up: Caching](#caching)**

Every cache call has a [span](#traces): `cache.wrap`, `cache.get` or `cache.delByPrefix`. The attributes hold the key or prefix, `cache.hit` (hit or not) and `cache.keys_unlinked` (how many keys got deleted). If Redis let it down and the cache worked around it, `cache.error` says `read`, `write` or `unlink`, but the span itself stays green, since the client app got its answer. Redis commands show up inside as child spans. In Jaeger a miss looks like `cache.wrap` with `cache.hit=false` and a MySQL query inside, and a hit has no database query inside.

---

#### Cache settings

**[:arrow_up: Caching](#caching)**

| Variable                   | Where          | What it sets                                  |
| -------------------------- | -------------- | --------------------------------------------- |
| `REDIS_HOST`, `REDIS_PORT` | all apps       | the Redis address, one for all apps           |
| `REDIS_PASSWORD`           | all apps       | the Redis password                            |
| `REDIS_TLS_CA`             | all apps       | path to the CA for TLS; empty means no TLS    |
| `REDIS_COMMAND_TIMEOUT_MS` | all apps       | timeout of one command, `500` in the examples |
| `CACHE_TTL_MS_DEFAULT`     | `customer-app` | TTL of catalog pages, `60000` in the examples |

The TypeORM query cache is off. It can be turned on with `cache: { type: 'ioredis' }`: TypeORM accepts the ioredis version 6 the template ships (`^5.0.4 || ^6.0.0` in its `peerDependencies`).

---

#### How to add your own cache

**[:arrow_up: Caching](#caching)**

1. Put the key and a prefix with a version in one place, for example `acme:<area>:v1:`: in the module's cache adapter, or, when one module stores the value and another one deletes it, in the contract of the core module that owns the data, like `core/contracts/src/product/keys`.
2. In the module's `outbound`, add a cache port (a command with `compute` and `ttlMs`) and a token for the TTL.
3. In `infrastructure/cache`, write an [adapter](#cache-on-a-request): it builds the key and calls `CACHE_PORT.wrap`. You don't need to write logs or handle Redis failures: `libs/cache` already does that.
4. In the module's `infrastructure/config`, bind the TTL token to a variable, and add the variable to the app's Joi schema and env files.
5. Wherever a write makes the value stale, invalidate the cache through your module's port: in a feature, after the write; in a core module, in the transaction's [`afterCommit`](#after-commit-hooks).

This works when there aren't many keys, since every write invalidates them all. The catalog, with no filters and capped `page` and `limit`, fits; a list with filters and search doesn't.

**[:grey_question: Task index](#task-index)**

---

#### How to check the cache

**[:arrow_up: Caching](#caching)**

The easiest way is the [Posting collections](#the-http-collections) in `.http/`: they sign the right users' tokens themselves, so you don't need to log in.

Send `GET /api/catalog/products` from the `customer-app` collection (`.http/customer-app/catalog/get-products/first-page.posting.yaml`) twice in a row. The first request doesn't find the page in the cache, reads it from the database and stores it in Redis; the second one takes it from the cache. In Jaeger the first one has `cache.wrap` with `cache.hit=false` and a MySQL query inside, and the second one has `cache.hit=true` and no MySQL query inside. Both requests still read the customer from MySQL outside `cache.wrap`: the [token check](#authorization-on-a-request) does that on every request.

```bash
curl -s "$ACME_CUSTOMER/catalog/products" -H "Authorization: Bearer $ACME_ANN_TOKEN"
```

If the first request is already a hit, the page was cached recently: wait a minute (the TTL) or rename a product in `staff-app` to invalidate the cache. The `staff-app` collection has `PATCH /api/catalog/products/102` for that (`.http/staff-app/catalog/product/update/rename-under-if-match.posting.yaml`): it sends a new product name as an editor with the `product:write` permission. Its `If-Match` header is the product version you expect to see. The request goes through the first time, and the next time it answers 412 because the version has moved on. Then remove the header (it's optional) or set it to the current version from the last response.

```bash
curl -s -X PATCH "$ACME_STAFF/catalog/products/102" \
  -H "Authorization: Bearer $ACME_EDITOR_TOKEN" \
  -H 'If-Match: 1' \
  -H 'Content-Type: application/json' \
  -d '{"name":"Renamed product"}'
```

**[:grey_question: Task index](#task-index)**

---

---

### Queues

**[:arrow_up: Mechanisms](#mechanisms)**

Queues are BullMQ on top of the same Redis as the cache. The apps use them to hand off work that doesn't have to happen inside the request: writing to the ledger and checking whether a product ran out after an order. All three apps add jobs, and only `processor-app` runs them.

1. [Which queues there are](#which-queues-there-are)
2. [Queues at startup](#queues-at-startup)
3. [How a job gets into a queue](#how-a-job-gets-into-a-queue)
4. [How a job runs](#how-a-job-runs)
5. [When a job fails](#when-a-job-fails)
6. [Scheduled jobs](#scheduled-jobs)
7. [Queue settings](#queue-settings)
8. [How to add a queue of your own](#how-to-add-a-queue-of-your-own)
9. [How to check the queues](#how-to-check-the-queues)

---

#### Which queues there are

**[:arrow_up: Queues](#queues)**

| Queue | Who adds jobs | What `processor-app` does |
| --- | --- | --- |
| `acme:queue:ledger-append` | all three apps, after a write | writes an entry to the ledger (table `ledger_entry`) |
| `acme:queue:product-stock-post-subtract` | `customer-app`, after an order | archives products whose stock dropped to zero |
| `acme:queue:idempotency-purge` | BullMQ, every 5 min on a [schedule](#scheduled-jobs) that `processor-app` registers on startup | deletes old and stuck idempotency keys |
| `acme:queue:product-sold-out-archive` | BullMQ, every 5 min on a [schedule](#scheduled-jobs) that `processor-app` registers on startup | archives active products with zero or less in stock |

The ledger gets customer registrations, orders, product creation, publishing and archiving, and restocks. Archiving a product that ran out of stock after an order (`processor-app` does it through the product core module) lands in the ledger as a regular `product-archived` with the order's [`correlationId`](#correlation-id). The scheduled archiving writes the same entry with the `correlationId` of its own run.

The shared queues (`acme:queue:ledger-append`, `acme:queue:product-stock-post-subtract`) are defined in `core/queues`, and the shape of their jobs in `@acme-core/contracts`, where every app can see them. A queue that only one processor knows about lives in that processor's `queues/` folder, like `acme:queue:idempotency-purge` and `acme:queue:product-sold-out-archive`. The names of all four are in `QueueNameEnum` from `core/queues`.

---

#### Queues at startup

**[:arrow_up: Queues](#queues)**

[`AppSetupBaseModule`](#http-at-startup) wires BullMQ into all three apps: the Redis address and password from `REDIS_*`, the key prefix from `QUEUE_PREFIX` and the shared [retry settings](#when-a-job-fails). Each module that adds jobs registers its queue itself, next to its adapter, and the module of a processor registers the queue it serves.

Only `processor-app` has workers (`@Processor`), so only it takes jobs. `customer-app` only adds jobs, and `staff-app` also reads the queues through [`/api/queues`](#when-a-job-fails), but neither runs jobs. If `processor-app` isn't running, jobs just pile up in Redis and run once it's back.

At startup `processor-app` also registers two schedules: the idempotency key purge and the archiving of sold-out products. If that fails, the app doesn't start.

---

#### How a job gets into a queue

**[:arrow_up: Queues](#queues)**

Take an order, `POST /api/orders` in `customer-app`:

1. The order, its `order_product` rows and the stock movements are written in one transaction.
2. After the commit, an `order-placed` entry goes to `acme:queue:ledger-append`, and the order's products go to `acme:queue:product-stock-post-subtract` to have their stock checked.
3. Both jobs carry the customer's id, and it ends up in the [ledger entries](#ledger-entries). They also carry the request's [`correlationId`](#correlation-id), so everything `processor-app` does with them later shows up in the logs under the same id.

A job is added only after the commit: if the transaction rolls back, no job ends up in the queue for a write that never happened. Where the case opens the transaction itself, the job is added on the next line after it; where the code works inside a transaction it didn't open, like an order or a stock movement, the job goes through [`afterCommit`](#after-commit-hooks).

Unlike the cache, the queue client waits for Redis while it's down. So that the request doesn't hang, each add is capped at `REDIS_COMMAND_TIMEOUT_MS` and retried up to `ENQUEUE_RETRY_ATTEMPTS` times. If that doesn't work, the write stays in the database, and an error goes to the log with the `correlationId` and what you need to add the job again by hand: the subject, the operation key and the user for the ledger, the products and the user for the stock check.

The error gets logged only while the process is alive. If it dies between the commit and the add, the job is lost without a trace: the database keeps no list of jobs still to be added, and a retry of the request with the same [idempotency key](#idempotency) returns the stored response without adding them. A missed stock check is covered by the [scheduled archiving](#scheduled-jobs), a missed ledger entry isn't covered by anything. If your project can't lose ledger entries, write the job to a table in the same transaction and add it to the queue from there.

A ledger job is deduplicated by its [operation key](#ledger-entries) (for example, `order-placed:<id>`): while a job with that key is waiting or running, a second identical one doesn't get into the queue. And if one does get in later, the ledger won't write the entry twice.

Here's how the ledger core module adds a job: its queue adapter retries the add, caps each attempt with a timeout and sets the dedup key.

```ts
// core/modules/src/ledger/infrastructure/queue/ledger-core-queue.adapter.ts
import { CorrelationContextHelper } from '@acme-libs/observability';
import { DeadlineHelper, ReplayRetryHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import type {
  ILedgerAppendQueuePayload,
  ILedgerCoreEnqueueCommand,
  ILedgerCorePort,
} from '@acme-core/contracts/ledger';

export class LedgerCoreQueueAdapter implements ILedgerCorePort {
  /*...*/
  public async enqueue(command: ILedgerCoreEnqueueCommand): Promise<void> {
    /*...*/
    const correlationId = CorrelationContextHelper.current(LedgerCoreQueueAdapter.name);
    const ledgerRecord = {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
      correlationId,
    };

    await ReplayRetryHelper.run(() => this.add(ledgerRecord), {
      maxAttempts: this.enqueueRetryAttempts,
      logger: this.logger,
      correlationId,
      label: 'Ledger enqueue',
      context: { subjectType, subjectId, actorType, actorId, operationKey },
      replayMessage:
        'Ledger enqueue failed permanently: the record may be absent from the queue and the ledger, replay this record',
    });
  }

  private async add(ledgerRecord: ILedgerAppendQueuePayload): Promise<void> {
    const { operationKey, subjectType, subjectId } = ledgerRecord;

    await DeadlineHelper.race(
      () =>
        this.queue.add(LedgerAppendQueue.NAME, ledgerRecord, {
          deduplication: { id: operationKey },
        }),
      {
        timeoutMs: this.enqueueTimeoutMs,
        message: `Enqueue timed out after ${this.enqueueTimeoutMs} ms`,
      },
    );
    /*...*/
  }
}
```

---

#### How a job runs

**[:arrow_up: Queues](#queues)**

`processor-app` takes a job, opens a context with its [`correlationId`](#correlation-id) and calls its case or a core module:

- a job from `acme:queue:ledger-append`: the processor writes an entry to the `ledger_entry` table in MySQL. If an entry with that operation key already exists, it writes nothing and logs that the entry was already there;
- a job from `acme:queue:product-stock-post-subtract`: the processor hands the products of the job to the product core module. It finds the ones that are active with zero or less in stock and handles them one by one, each in its own transaction: it locks the product, sums the stock again and archives the product. After each commit it invalidates the catalog cache and sends `product-archived` to the ledger.

Jobs aren't validated: the template's own apps add them, typed by the contract. If you change the shape of a job, the jobs already in Redis keep the old shape until they've all run, so for a while the processor gets both.

Here's the ledger processor:

```ts
// apps/processor-app/src/processors/ledger-append/presentation/ledger-append.processor.ts
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Job, JobsOptions } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { JobFailureHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { LedgerAppendProcessCase } from '../application';

@Processor(LedgerAppendQueue.NAME)
export class LedgerAppendProcessor extends WorkerHost {
  constructor(
    private readonly processCase: LedgerAppendProcessCase,
    @InjectPinoLogger(LedgerAppendProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  public async process(job: Job<ILedgerAppendQueuePayload>): Promise<void> {
    const { data } = job;
    const {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
      correlationId,
    } = data;

    await CorrelationContextHelper.run(
      () =>
        this.processCase.execute({
          operationKey,
          subjectType,
          subjectId,
          action,
          actorType,
          actorId,
          payload,
          occurredAt,
        }),
      correlationId,
    );
  }

  @OnWorkerEvent('failed')
  public async onWorkerFailed(job: Job<ILedgerAppendQueuePayload>, error: Error): Promise<void> {
    const { data, attemptsMade, opts } = job;
    const { operationKey, correlationId } = data;
    const { attempts } = opts as Required<Pick<JobsOptions, 'attempts'>>;

    await CorrelationContextHelper.run(() => {
      JobFailureHelper.report({
        logger: this.logger,
        label: 'Ledger record',
        context: { operationKey },
        attempt: attemptsMade,
        attempts,
        error,
      });

      return Promise.resolve();
    }, correlationId);
  }
}
```

---

#### When a job fails

**[:arrow_up: Queues](#queues)**

If the case throws, BullMQ retries the job: 3 attempts in total, the second one after a second, the third after two. Every failed attempt is logged: as a warning while attempts are left, as an error after the last one. A job that ran out of attempts stays in Redis among the failed ones.

`BullSetupModule` sets the attempts and delays: it wires BullMQ into all three apps and passes these settings as `defaultJobOptions`, the defaults for every job in every queue.

```ts
// libs/queue/src/bull/bull-setup.module.ts
import type { BullRootModuleOptions } from '@nestjs/bullmq';

export class BullSetupModule {
  private static readonly DEFAULT_JOB_OPTIONS: BullRootModuleOptions['defaultJobOptions'] = {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: true,
  };
  /*...*/
}
```

- `attempts: 3` means three runs in total: the first one and two retries.
- `backoff: { type: 'exponential', delay: 1000 }` doubles the pause before a retry with every failure: 1000 ms after the first, 2000 ms after the second. That's where "the second one after a second, the third after two" comes from. With more attempts, the fourth would wait 4 seconds and the fifth 8.
- `removeOnComplete: true` deletes a completed job from Redis right away.

The apps don't change these settings when they add a job, so they're the same for every queue. The only exceptions are in the tests: the `staff-app` e2e context, the `processor-app` e2e and the `staff-app` system suite add a ledger job with `attempts: 1` so that it lands among the failed ones right away. Why this is a constant and not an environment variable is covered in [Queue settings](#queue-settings).

```mermaid
stateDiagram-v2
    [*] --> waiting: added after the commit
    waiting --> active: processor-app took it
    active --> completed: the case finished
    active --> delayed: error, attempts left
    delayed --> waiting: after 1 or 2 seconds
    active --> failed: the third attempt failed
    failed --> waiting: retry through /api/queues
    failed --> [*]: DELETE through<br/>/api/queues
```

The whole path of a job from an order to `processor-app`, with a diagram, is in [Customer order](#customer-order).

Failed jobs are looked at and handled through `/api/queues` in `staff-app`:

| Route | Permission | What it does |
| --- | --- | --- |
| `GET /api/queues` | `queue:read` | the queues by name, their pause and job counts by state |
| `GET /api/queues/:queueName/jobs/failed` | `queue:read` | the failed jobs, the latest failure first, each with its `payload`, attempts, reason and stack |
| `POST /api/queues/:queueName/jobs/failed/:jobId/retry` | `queue:retry` | returns the job to the queue |
| `DELETE /api/queues/:queueName/jobs/failed/:jobId` | `queue:delete` | deletes the job |

In `:queueName` the queue goes without the prefix and only a queue with retries is taken: `ledger-append` or `product-stock-post-subtract`, not `acme:queue:ledger-append`. Any other name, a scheduled queue included, answers 400 `VALIDATION_FAILED`.

Returning a job gives it one more attempt, not three new ones: if it fails again, it's back among the failed ones. Deleting logs the job's data: for a ledger entry, that's the last place it can be restored from. `acme:queue:idempotency-purge` and `acme:queue:product-sold-out-archive` aren't on the list: their failures don't fail the job, more on that in [Scheduled jobs](#scheduled-jobs).

---

#### Scheduled jobs

**[:arrow_up: Queues](#queues)**

Two jobs run on a schedule: the idempotency key purge and the archiving of sold-out products. They're started by BullMQ, not by a timer in the process. At startup every copy of `processor-app` registers the schedule `*/5 * * * *` of each job under the same id, so Redis holds one schedule per job no matter how many copies there are, and every 5 minutes exactly one of them runs the job. Here's how the purge registers its schedule; the archiving does the same in its processor, `ProductSoldOutArchiveProcessor`:

```ts
// apps/processor-app/src/processors/idempotency-purge/presentation/idempotency-purge.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { OnApplicationBootstrap } from '@nestjs/common';

import { CorrelationContextHelper } from '@acme-libs/observability';

import { IdempotencyPurgeQueue } from '../queues';

@Processor(IdempotencyPurgeQueue.NAME)
export class IdempotencyPurgeProcessor extends WorkerHost implements OnApplicationBootstrap {
  private static readonly PATTERN = '*/5 * * * *';
  /*...*/
  public async onApplicationBootstrap(): Promise<void> {
    await CorrelationContextHelper.run(() => this.schedule());
  }
  /*...*/
  private async schedule(): Promise<void> {
    const pattern = IdempotencyPurgeProcessor.PATTERN;

    await this.queue.upsertJobScheduler(
      IdempotencyPurgeQueue.NAME,
      { pattern },
      { name: IdempotencyPurgeQueue.NAME },
    );

    this.logger.info({ pattern }, 'Idempotency purge scheduled');
  }
  /*...*/
}
```

The purge calls `IDEMPOTENCY_CORE_PORT.purge`: the idempotency core module deletes keys older than `IDEMPOTENCY_KEY_TTL_HOURS` and keys stuck "in flight" longer than `IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES` (their holder died before it could release them). If the purge fails, it logs a warning and completes anyway: the next one tries again in 5 minutes.

The archiving calls `PRODUCT_CORE_PORT.archiveSoldOut` for the whole catalog. The product core module finds active products with zero or less in stock, products with no movements at all included, and handles them one by one, each in its own transaction:

```ts
// core/modules/src/product/application/cases/product-core-archive-sold-out.case.ts
import type { IProductCoreArchiveSoldOutCommand } from '@acme-core/contracts/product';

import type { ProductAggregate } from '../../domain';

export class ProductCoreArchiveSoldOutCase {
  /*...*/
  public async execute(command: IProductCoreArchiveSoldOutCommand): Promise<void> {
    const { productIds } = command;
    const soldOutProductIds = await this.readRepository.findSoldOutIds({ productIds });
    const archivedProductIds: string[] = [];
    const failures: unknown[] = [];

    for (const productId of soldOutProductIds) {
      try {
        const isArchived = await this.archiveOne(command, productId);

        if (isArchived) {
          archivedProductIds.push(productId);
        }
      } catch (error) {
        this.logger.warn(
          { err: error, id: productId },
          'Sold-out product archive failed, the others go on',
        );
        failures.push(error);
      }
    }
    /*...*/
  }
  /*...*/
  private async archiveSoldOut(product: ProductAggregate): Promise<boolean> {
    const isInStock = await this.productStock.lockIsInStock({ productId: product.id });

    return product.archiveSoldOut(isInStock);
  }
}
```

The search takes no locks, so the stock is summed again under the [row lock](#row-locks): a product restocked in the meantime stays on sale. After each commit the module invalidates the catalog cache and sends `product-archived` to the ledger with the `system` [actor](#ledger-entries). After an order the [stock check](#how-a-job-runs) usually gets there first, and the schedule picks up what it missed: a product whose check job was lost or failed. If a product can't be archived, the module logs a warning with its id and goes on with the others. Such a run logs one more warning at the end and completes anyway, and the next run tries that product again.

---

#### Queue settings

**[:arrow_up: Queues](#queues)**

| Variable | Where | What it sets |
| --- | --- | --- |
| `QUEUE_PREFIX` | all apps | prefix of the queue keys in Redis, `acme:queue` in the examples |
| `ENQUEUE_RETRY_ATTEMPTS` | all apps | how many times to try adding a job, `3` in the examples |
| `REDIS_COMMAND_TIMEOUT_MS` | all apps | how long to wait for one attempt to add a job |
| `IDEMPOTENCY_KEY_TTL_HOURS` | `processor-app` | how long an idempotency key lives, `24` in the examples |
| `IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES` | `processor-app` | when a stuck key gets released, `5` in the examples |

`QUEUE_PREFIX` has to be the same in every app of one environment, otherwise an app adds jobs where `processor-app` doesn't look for them. The e2e suites have their own prefix, `acme-e2e:queue`: a local run and the e2e share one Redis, and without it a local `processor-app` would grab the jobs of the tests.

The number of attempts (3) and the delays between them aren't variables but a constant in `libs/queue/src/bull/bull-setup.module.ts`. Several apps write to a shared queue, and if each one took the number of attempts from its own `.env`, the same jobs would be retried differently. Completed jobs are removed from Redis.

---

#### How to add a queue of your own

**[:arrow_up: Queues](#queues)**

1. Add the queue's name to `QueueNameEnum` in `core/queues`. If the queue is shared, add its class to `core/queues/src/definitions` (`NAME` and `register()`) and the job type to `@acme-core/contracts`; if it's only needed in `processor-app`, put it in its processor's `queues/`.
2. In the module that adds jobs, write an [adapter](#how-a-job-gets-into-a-queue) in `infrastructure/queue`: it injects the queue with `@InjectQueue` and adds the job with a time limit. Register the queue in the module root, next to the adapter.
3. In the adapter, add the job through `ReplayRetryHelper.run` from `@acme-libs/toolkit`, the way the ledger does, and call the adapter after the commit. The helper calls the add up to `ENQUEUE_RETRY_ATTEMPTS` times in a row, with no pause between attempts. Every failed attempt except the last one logs a `warn`, and after the last one it logs an `error` with the [`correlationId`](#correlation-id), the context, and your `replayMessage`, which says what got lost and what to replay by hand. The helper doesn't throw: the data is already committed, so the request still answers with success. The adapter caps how long one attempt takes, not the helper. The response waits for all attempts, so in the worst case the request gets longer by `ENQUEUE_RETRY_ATTEMPTS × REDIS_COMMAND_TIMEOUT_MS`.
4. In `processor-app`, add a [processor](#how-a-job-runs): a class extending `WorkerHost` with `@Processor(<queue name>)` that opens a context with the job's `correlationId` and calls the case. Register the queue in the processor's module. For failed attempts, use `@OnWorkerEvent('failed')`.
5. Make the processing safe to repeat: the same job can arrive twice.
6. If failed jobs need handling by hand, register the queue in the `queue` module of `staff-app`, add it to `QueueRegistryAdapter`, and add its name to `RETRYABLE_QUEUE_NAMES` in `core/queues`: the routes take only names from that list.

**[:grey_question: Task index](#task-index)**

---

#### How to check the queues

**[:arrow_up: Queues](#queues)**

You need `customer-app`, `staff-app` and `processor-app` running. With the [Posting collections](#the-http-collections) in `.http/` or curl (variables from [Requests with curl](#requests-with-curl)):

1. Send an order, `.http/customer-app/order/place/two-units.posting.yaml`. Its idempotency key is fixed, so for a second order change `Idempotency-Key`, otherwise you get the first response back.

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: queue-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100"]}'
   ```

2. Look at the ledger: `.http/staff-app/ledger/get-many/one-correlation-id.posting.yaml` with the order's `correlationId` shows the `order-placed` entry. If it isn't there and `processor-app` is running, check `QUEUE_PREFIX` in all three apps.

   ```bash
   curl -s "$ACME_STAFF/ledger/entries?correlationId=<the order's x-correlation-id>" \
     -H "Authorization: Bearer $ACME_VIEWER_TOKEN"
   ```

3. `.http/staff-app/queue/get-many/all-queues.posting.yaml` shows the job counts. Stop `processor-app` and send another order, and you'll see jobs in `waiting`; once `processor-app` starts, they run.

   ```bash
   curl -s "$ACME_STAFF/queues" -H "Authorization: Bearer $ACME_VIEWER_TOKEN"
   ```

**[:grey_question: Task index](#task-index)**

---

---

### Observability

**[:arrow_up: Mechanisms](#mechanisms)**

You can see what an app is doing in three ways: pino logs, OpenTelemetry traces in Jaeger, and the health routes. A [`correlationId`](#correlation-id) ties one user action together: the request's logs, the queue jobs, and everything `processor-app` does for them all carry it. The code lives in `libs/observability` and `libs/health`.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    subgraph REQ["request in customer-app"]
        L1["pino logs<br/>correlationId and traceId"]
        S1["spans of the request trace"]
    end
    subgraph JOB["job in processor-app"]
        L2["pino logs<br/>same correlationId"]
        S2["spans of another trace"]
    end
    REQ -- "job with the correlationId,<br/>no trace context" --> JOB
    L1 & L2 --> OUT["stdout"]
    S1 & S2 -- "OTLP/HTTP" --> COL["OpenTelemetry Collector"]
    COL --> JA["Jaeger"]
```

Logs and traces take different paths: logs go to stdout, where the environment collects them, and spans go through the collector to Jaeger. Only the `correlationId` carries over through a queue; the [trace](#traces) breaks there.

1. [Observability at startup](#observability-at-startup)
2. [Correlation ID](#correlation-id)
3. [Logs](#logs)
4. [Traces](#traces)
5. [Health](#health)
6. [Observability settings](#observability-settings)
7. [How to log and trace your own code](#how-to-log-and-trace-your-own-code)
8. [How to check observability](#how-to-check-observability)

---

#### Observability at startup

**[:arrow_up: Observability](#observability)**

- The first line of `main.ts` is `import '@acme-libs/observability/tracer/tracer-start'`. The tracer has to start before Nest, `mysql2` and ioredis load, otherwise auto-instrumentation can't hook into them. The env file is already read by then: Node loads it with the `--env-file` flag before any app code runs.
- The tracer starts only when `OTEL_SDK_DISABLED=false`. It's off in `.env.test`.
- While Nest builds the modules, its logs pile up in a buffer (`bufferLogs`) and go to pino once the app plugs it in. If a module fails to build (a config error, a missing provider), Nest itself catches the error inside `NestFactory.create`: it prints the error with its own console logger (`[Nest] … ERROR [ExceptionHandler]`), not with pino, so in production that line isn't JSON either, and it exits the process with code 1. `BootstrapLogger` writes the errors that come later, from `bootstrap.execute()`, such as a taken port, and the process exits with code 1 too.
- The observability variables are required by the config schema: without `LOG_LEVEL` or any of the `OTEL_*` ones except `OTEL_DIAG_LOG_LEVEL`, the app won't start.
- On shutdown, the app waits for the tracer to send the [spans](#traces) it has collected.

Here's `main.ts` of `staff-app`; the other two apps differ only in the app name and module:

```ts
// apps/staff-app/src/main.ts
import '@acme-libs/observability/tracer/tracer-start';

import { NestFactory } from '@nestjs/core';
import type { NestApplicationOptions } from '@nestjs/common';

import { AppBootstrap, AppHttpAdapter } from '@acme-libs/app';
import { AppNameEnum } from '@acme-libs/kernel';
import { BootstrapLogger } from '@acme-libs/observability';
import { AppModule } from '@acme-staff/app';

void (async () => {
  const appName = AppNameEnum.STAFF_APP;
  const logger = BootstrapLogger.setup(appName);
  const options: NestApplicationOptions = { bufferLogs: true };

  try {
    const httpAdapter = AppHttpAdapter.create(appName);
    const app = await NestFactory.create(AppModule, httpAdapter, options);
    const bootstrap = AppBootstrap.create(app, appName);

    await bootstrap.execute();
  } catch (error) {
    logger.error(error, `${appName} bootstrap error`);

    process.exit(1);
  }
})();
```

---

#### Correlation ID

**[:arrow_up: Observability](#observability)**

It's a UUID for one action: the request, the jobs it added, and how they ran in `processor-app`.

- An incoming request can bring its own id in the `x-correlation-id` header. Only a UUID is taken: with no header, a new id is made, and with something that isn't a UUID, a new one is made too, and a warning goes to the log with the length of what came in (the value itself isn't logged).
- The id goes back to the client app in the same response header and lives in the request context (`nestjs-cls`), where the logger and the queue adapters pick it up.
- Every queue job carries the `correlationId`, and `processor-app` runs the job in a context with it. The [scheduled jobs](#scheduled-jobs) have no request behind them, so each run gets a new id.
- The id is saved in the database too: in the `ledger_entry` ledger table and in note revisions. The ledger in `staff-app` can filter by it.
- If code calls `CorrelationContextHelper.current()` outside a context, the helper makes a new id and logs a warning: that means the entry point didn't open a context.

Two helpers check the incoming id, open a context and read the id:

```ts
// libs/observability/src/correlation/correlation-id.helper.ts
import { randomUUID } from 'crypto';
import { PinoLogger } from 'nestjs-pino';

import type { Maybe } from '@acme-libs/toolkit';

export class CorrelationIdHelper {
  private static readonly UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  /*...*/
  public static fromInbound(inbound: Maybe<string>): string {
    if (inbound === undefined || inbound === '') {
      return randomUUID();
    }

    if (CorrelationIdHelper.UUID_PATTERN.test(inbound)) {
      return inbound;
    }

    const mintedId = randomUUID();

    (PinoLogger.root as Maybe<typeof PinoLogger.root>)?.warn(
      { correlationId: mintedId, inboundLength: inbound.length },
      'Invalid inbound correlationId: not a UUID, a new correlationId is minted',
    );

    return mintedId;
  }
}
```

```ts
// libs/observability/src/correlation/correlation-context.helper.ts
import { randomUUID } from 'crypto';
import { CLS_ID, ClsServiceManager } from 'nestjs-cls';
import { PinoLogger } from 'nestjs-pino';

import type { Maybe } from '@acme-libs/toolkit';

import { CorrelationIdHelper } from './correlation-id.helper';

export class CorrelationContextHelper {
  public static async run<T>(callback: () => Promise<T>, inbound?: string): Promise<T> {
    const correlationId = CorrelationIdHelper.fromInbound(inbound);
    const cls = ClsServiceManager.getClsService();

    return await cls.run({ ifNested: 'override' }, () => {
      cls.set(CLS_ID, correlationId);

      return callback();
    });
  }

  public static current(context: string): string {
    const correlationId = ClsServiceManager.getClsService().getId() as Maybe<string>;

    if (correlationId) {
      return correlationId;
    }

    const mintedId = randomUUID();

    (PinoLogger.root as Maybe<typeof PinoLogger.root>)?.warn(
      { context, correlationId: mintedId },
      'No correlation context: the entry point does not open one, a new correlationId is minted',
    );

    return mintedId;
  }
}
```

---

#### Logs

**[:arrow_up: Observability](#observability)**

- pino writes the logs through `nestjs-pino`. Locally it's one colored line per event (`[staff-app] [Context] message`); in production (`NODE_ENV=production`) it's JSON to stdout, and collecting it is the environment's job.
- Every line gets `app`, `correlationId` and, when the tracer is on, the `traceId` and `spanId` of the current [span](#traces). With the `traceId` from a log line, you can find the trace in Jaeger.
- Every HTTP request gets one line like `GET /api/catalog/products 200 12ms`: responses below 400 are `info`, 4xx are `warn`, 5xx and exceptions are `error`.
- What gets cut and masked in the logs is in [What stays inside](#what-stays-inside).
- `LOG_LEVEL` sets the level, from `trace` to `fatal`; `silent` turns the logs off. `.env.test` has `fatal`, so the e2e suites print only `fatal` lines. In production the config schema allows only `trace`, `debug` or `info`.

The extra fields on every line and the levels of the request line are set in the logger config:

```ts
// libs/observability/src/logger/logger-setup.config.ts
import { trace } from '@opentelemetry/api';
import { ClsServiceManager } from 'nestjs-cls';
import type { Params } from 'nestjs-pino';
import type { Options } from 'pino-http';

import type { AppNameEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

import { CorrelationIdHelper } from '../correlation/correlation-id.helper';

export class LoggerSetupConfig implements Params {
  /*...*/
  constructor(appName: AppNameEnum) {
    /*...*/
    const baseOptions: Options = {
      /*...*/
      mixin: () => {
        const correlationId = ClsServiceManager.getClsService().getId() as Maybe<string>;
        const span = trace.getActiveSpan()?.spanContext();
        const correlation = correlationId === undefined ? {} : { correlationId };
        const tracing = span ? { traceId: span.traceId, spanId: span.spanId } : {};

        return { app: appName, ...correlation, ...tracing };
      },
      genReqId: (req, res) => CorrelationIdHelper.resolve(req, res),
      customLogLevel: (_req, res, error) => {
        if (error || res.statusCode >= 500) {
          return 'error';
        }

        return res.statusCode >= 400 ? 'warn' : 'info';
      },
      customSuccessMessage: (req, res, responseTime) =>
        `${req.method} ${req.url} ${res.statusCode} ${responseTime}ms`,
      /*...*/
    };
    /*...*/
  }
}
```

---

#### Traces

**[:arrow_up: Observability](#observability)**

A trace is everything one request did, broken down into operations. Each operation is a span: it has a name, a start time and a duration, attributes (key–value pairs such as `cache.hit=true`) and a status, error or not. Spans nest: a MySQL query run inside a route is a child span of the route's span. All spans of one trace share a `traceId`, and each span has its own `spanId`. In Jaeger a trace looks like a staircase of spans on a timeline: you see what ran inside what and how long it took.

Traces rest on two tools with different roles. OpenTelemetry is there to write traces: it's a standard and a set of libraries where the SDK inside the app creates spans, auto-instrumentation wraps HTTP, MySQL and Redis without any code from you, and an exporter sends the spans over OTLP. OpenTelemetry can't store or show traces. Jaeger is there to look at traces: it receives spans, assembles them into traces by `traceId`, stores them and lets you search by service, route, duration or the `traceId` from a log line. Jaeger doesn't create spans itself. That's why they need each other: without OpenTelemetry in the app, Jaeger has nothing to show, and without Jaeger the spans have nowhere to go and nowhere to be seen. The only thing tying them together is the OTLP protocol: the app doesn't know Jaeger is on the other end, so it can be swapped for any other system that accepts OTLP without touching the code. Only the `exporters` in the collector config change.

- The tracer is the OpenTelemetry SDK with Node auto-instrumentation. Out of the box, it writes spans for HTTP requests, MySQL queries and Redis commands. Only the [cache](#cache-traces) has its own spans.
- `@nestjs/platform-node` is an ES module, so Node loads `http` for it without `require`, the place where auto-instrumentation hooks in. That's why `TracerHelper` registers the synchronous hooks of `import-in-the-middle` for `http` and `https` before the SDK starts: without them, a request gets no span, and its log lines get no `traceId`.
- The span of an HTTP request is named by its method and route, like `GET /api/catalog/products/:productId`, and holds the route in `http.route`. `NodeAdapter` puts the route on the request, and `TracerHelper` takes it from there in `applyCustomAttributesOnSpan`. A request that matched no route, like a 404 or a CORS preflight, gets the method alone, like `GET` or `OPTIONS`.
- Spans go over OTLP/HTTP to `OTEL_EXPORTER_OTLP_ENDPOINT`. OTLP (OpenTelemetry Protocol) is OpenTelemetry's standard protocol for sending traces, metrics and logs, and both the collector and Jaeger speak it. It has two transports: HTTP on port 4318, which the apps use via `@opentelemetry/exporter-trace-otlp-http`, and gRPC on port 4317. The OpenTelemetry Collector (`otel-collector.config.yaml`) receives the spans, batches them once a second and forwards them to Jaeger, also over OTLP, but via gRPC.
- In Jaeger, the service is named after `OTEL_SERVICE_NAME`, and the environment comes from `OTEL_RESOURCE_ATTRIBUTES`.
- A trace doesn't continue through a queue: the job holds only the [`correlationId`](#correlation-id), not the trace context. So what `processor-app` does won't show up inside the request's trace. You can tie them together by `correlationId` in the logs.
- Values stay out of the spans. A MySQL query is recorded with `?` in place of its values, and a Redis command by its name alone: the arguments of `evalsha` would hold the data of a queue job.
- The text of a MySQL error stays out too, because for a duplicate key it holds the value itself, like an email. The span keeps its error status, and a recorded exception keeps the stack and the code, like `ER_DUP_ENTRY`. The name of the key is in the [log](#what-stays-inside), under the same `traceId`.

The instrumentation settings name the HTTP spans by route and hide the values, and `RedactingTraceExporter` passes every span through `SpanRedactHelper` before sending it:

```ts
// libs/observability/src/tracer/tracer.helper.ts
import type { Span } from '@opentelemetry/api';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ATTR_HTTP_ROUTE } from '@opentelemetry/semantic-conventions';
import { register } from 'import-in-the-middle/register-hooks.mjs';
import type { ClientRequest, IncomingMessage } from 'http';

import { RedactingTraceExporter } from './redacting-trace.exporter';

export class TracerHelper {
  public static start(): NodeSDK | null {
    /*...*/
    register({ include: ['http', 'https'] });

    /*...*/
    const traceExporter = new RedactingTraceExporter();
    const autoInstrumentations = getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-http': {
        applyCustomAttributesOnSpan: (span, request) => TracerHelper.nameByRoute(span, request),
      },
      '@opentelemetry/instrumentation-mysql2': { maskStatement: true },
      '@opentelemetry/instrumentation-ioredis': {
        dbStatementSerializer: (commandName) => commandName,
      },
    });
    /*...*/
  }

  private static nameByRoute(span: Span, request: ClientRequest | IncomingMessage): void {
    const { route } = request as { route?: { path: string } };

    if (route === undefined) {
      return;
    }

    span.setAttribute(ATTR_HTTP_ROUTE, route.path);
    span.updateName(`${request.method} ${route.path}`);
  }
}
```

```ts
// libs/observability/src/tracer/span-redact.helper.ts
import {
  ATTR_DB_SYSTEM_NAME,
  ATTR_EXCEPTION_MESSAGE,
  ATTR_EXCEPTION_STACKTRACE,
  ATTR_EXCEPTION_TYPE,
  DB_SYSTEM_NAME_VALUE_MYSQL,
} from '@opentelemetry/semantic-conventions';
import type { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

type ExportedSpan = Parameters<OTLPTraceExporter['export']>[0][number];
type EventAttributes = ExportedSpan['events'][number]['attributes'];

export class SpanRedactHelper {
  private static readonly MYSQL_CODE_PATTERN = /^ER_/;

  public static redact(span: ExportedSpan): void {
    const isMysqlSpan = span.attributes[ATTR_DB_SYSTEM_NAME] === DB_SYSTEM_NAME_VALUE_MYSQL;
    const mysqlFailures = span.events
      .map(({ attributes }) => attributes)
      .filter((attributes) => SpanRedactHelper.isMysqlFailure(attributes));

    mysqlFailures.forEach((attributes) => SpanRedactHelper.redactFailure(attributes));

    if (isMysqlSpan || mysqlFailures.length > 0) {
      delete span.status.message;
    }
  }

  private static isMysqlFailure(
    attributes: EventAttributes,
  ): attributes is NonNullable<EventAttributes> {
    const code = attributes?.[ATTR_EXCEPTION_TYPE];

    return typeof code === 'string' && SpanRedactHelper.MYSQL_CODE_PATTERN.test(code);
  }

  private static redactFailure(attributes: NonNullable<EventAttributes>): void {
    const code = String(attributes[ATTR_EXCEPTION_TYPE]);
    const message = String(attributes[ATTR_EXCEPTION_MESSAGE]);
    const stack = String(attributes[ATTR_EXCEPTION_STACKTRACE]);

    attributes[ATTR_EXCEPTION_MESSAGE] = code;
    attributes[ATTR_EXCEPTION_STACKTRACE] = stack.replaceAll(message, () => code);
  }
}
```

---

#### Health

**[:arrow_up: Observability](#observability)**

Each app has two routes that need no authorization. One `HealthController` from `libs/health` serves them: `HealthModule.forRoot(<app name>)` in `AppModule` registers it.

| Route | What it checks | Response |
| --- | --- | --- |
| `GET /api/health` | that the process is alive, no deps | 200, `status: ok`, the app name and `uptimeMs`, whole milliseconds since the start: a monitor that wants seconds divides it by 1000 |
| `GET /api/health/ready` | that MySQL and Redis answer right now | 200 `ready` or 503 `not-ready`, the status of each one |

Readiness runs `SELECT 1` in MySQL and reads the `acme:health:probe` key from Redis, in parallel. Each check gets 1 second, a constant in `HealthDependencyProbeAdapter`. In the response, each dependency has a `status` (`ok` or `error`) and `latencyMs`, and on a failure a warning with the list of failed ones goes to the log.

```ts
// libs/health/src/infrastructure/dependency-probe/health-dependency-probe.adapter.ts
import { HealthDependencyStatusEnum } from '@acme-libs/kernel';
import { DeadlineHelper } from '@acme-libs/toolkit';

import type {
  IHealthDependenciesView,
  IHealthDependencyProbePort,
  IHealthDependencyView,
} from '../../outbound';

export class HealthDependencyProbeAdapter implements IHealthDependencyProbePort {
  /*...*/
  private static readonly CACHE_KEY = 'acme:health:probe';
  private static readonly TIMEOUT_MS = 1000;
  /*...*/
  public async probeAll(): Promise<IHealthDependenciesView> {
    const [database, cache] = await Promise.all([
      HealthDependencyProbeAdapter.timed(() => this.dataSource.query('SELECT 1')),
      HealthDependencyProbeAdapter.timed(() =>
        this.cache.get(HealthDependencyProbeAdapter.CACHE_KEY),
      ),
    ]);

    return { database, cache };
  }

  private static async timed(probe: () => Promise<unknown>): Promise<IHealthDependencyView> {
    const startedAt = Date.now();

    try {
      await DeadlineHelper.race(probe, {
        timeoutMs: HealthDependencyProbeAdapter.TIMEOUT_MS,
        message: 'probe timed out',
      });

      return { status: HealthDependencyStatusEnum.OK, latencyMs: Date.now() - startedAt };
    } catch {
      return { status: HealthDependencyStatusEnum.ERROR, latencyMs: null };
    }
  }
}
```

The Docker image checks `GET /api/health` every 10 seconds. Liveness doesn't touch the database on purpose: if MySQL is down, restarting the app won't help. That's what readiness is for: it says it's too early to send traffic.

---

#### Observability settings

**[:arrow_up: Observability](#observability)**

| Variable | Where | What it sets |
| --- | --- | --- |
| `LOG_LEVEL` | all apps | log level, `info` in the examples; `fatal` in `.env.test` |
| `OTEL_SDK_DISABLED` | all apps | `false` turns the tracer on, `true` off; `true` in `.env.test` |
| `OTEL_SERVICE_NAME` | all apps | service name in Jaeger, the app name in the examples |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | all apps | where to send spans, the test infrastructure's collector in the examples |
| `OTEL_RESOURCE_ATTRIBUTES` | all apps | attributes on every span, `deployment.environment=local` in the examples |
| `OTEL_DIAG_LOG_LEVEL` | all apps | optional; `debug` turns on the SDK's own diagnostics, `none` in the examples |

If traces don't arrive, set `OTEL_DIAG_LOG_LEVEL=debug`: the SDK starts printing what it's doing to the console.

---

#### How to log and trace your own code

**[:arrow_up: Observability](#observability)**

- A log: a case takes `LOGGER_PORT`, an adapter injects `PinoLogger` with `@InjectPinoLogger(<class>.name)`. Write `logger.info({ ...fields }, 'message')`. `correlationId` and `traceId` get added on their own.
- A new entry point without HTTP (a processor, a schedule): wrap the work in [`CorrelationContextHelper.run(() => <work>, <incoming id>)`](#correlation-id), the way the `processor-app` [processors](#how-a-job-runs) do. If there's no incoming id, leave the second argument out and a new one gets made.
- A span of your own: `trace.getTracer(<name>).startActiveSpan(...)` from `@opentelemetry/api`, like in `CacheTracerAdapter` (`libs/cache`).
- A new dependency in readiness: add a check to [`HealthDependencyProbeAdapter.probeAll`](#health) and a field to `IHealthDependenciesView`.

`CacheTracerAdapter` opens a span, records an error in it and ends it whatever happens:

```ts
// libs/cache/src/infrastructure/tracer/cache-tracer.adapter.ts
import { SpanStatusCode, trace, type Exception } from '@opentelemetry/api';

import type { ICacheTracerPort, ICacheTracerSpanCommand } from '../../outbound';

export class CacheTracerAdapter implements ICacheTracerPort {
  /*...*/
  private static readonly TRACER_NAME = '@acme-libs/cache';

  public async span<T>(command: ICacheTracerSpanCommand<T>): Promise<T> {
    const { name, attributes, work } = command;
    const tracer = trace.getTracer(CacheTracerAdapter.TRACER_NAME);

    return await tracer.startActiveSpan(name, async (span) => {
      const collected = { ...attributes };

      try {
        return await work(collected);
      } catch (error) {
        span.recordException(error as Exception);
        span.setStatus({ code: SpanStatusCode.ERROR });

        throw error;
      } finally {
        span.setAttributes(collected);
        span.end();
      }
    });
  }
}
```

**[:grey_question: Task index](#task-index)**

---

#### How to check observability

**[:arrow_up: Observability](#observability)**

You need the apps and the test infrastructure running. With the [Posting collections](#the-http-collections) in `.http/` or curl (variables from [Requests with curl](#requests-with-curl)):

1. `.http/staff-app/health/liveness/no-correlation-id.posting.yaml`, `uuid-correlation-id` and `correlation-id-that-is-not-a-uuid` show the three `x-correlation-id` cases: no header, a UUID, and some other value. In the third, a warning shows up in the `staff-app` log.

   ```bash
   curl -s -D - -o /dev/null "$ACME_STAFF/health"

   curl -s -D - -o /dev/null "$ACME_STAFF/health" \
     -H 'x-correlation-id: 0f8fad5b-d9cb-469f-a165-70867728950e'

   curl -s -D - -o /dev/null "$ACME_STAFF/health" \
     -H 'x-correlation-id: not-a-uuid'
   ```

2. `.http/staff-app/health/readiness/ready.posting.yaml` returns 200 with the MySQL and Redis statuses.

   ```bash
   curl -s "$ACME_STAFF/health/ready"
   ```

3. Send an order, `.http/customer-app/order/place/two-units.posting.yaml`, and take `x-correlation-id` from the response. With that id, you'll find lines in the `customer-app` and `processor-app` logs and an entry in the ledger (`.http/staff-app/ledger/get-many/one-correlation-id.posting.yaml`).

   ```bash
   curl -si -X POST "$ACME_CUSTOMER/orders" \
     -H "Authorization: Bearer $ACME_ANN_TOKEN" \
     -H 'Idempotency-Key: obs-order-1' \
     -H 'Content-Type: application/json' \
     -d '{"productIds":["100"]}'

   curl -s "$ACME_STAFF/ledger/entries?correlationId=<the order's x-correlation-id>" \
     -H "Authorization: Bearer $ACME_VIEWER_TOKEN"
   ```

4. Take the `traceId` from any log line of that request in `customer-app` and open it in Jaeger: <http://localhost:16687>. Inside are the spans of the route, the MySQL queries and the Redis commands.

**[:grey_question: Task index](#task-index)**

---

---

### Configuration

**[:arrow_up: Mechanisms](#mechanisms)**

All settings come from environment variables, and none of them has a default: if a variable is missing or its value is off, the app won't start. That way production can't quietly start with a local password or a disabled limit. The code lives in `libs/config` and in each app's `app/setup/config`.

1. [Configuration at startup](#configuration-at-startup)
2. [Where the values come from](#where-the-values-come-from)
3. [Config schema](#config-schema)
4. [How code reads the values](#how-code-reads-the-values)
5. [Migrations and scripts config](#migrations-and-scripts-config)
6. [How to add a variable](#how-to-add-a-variable)
7. [How to check the configuration](#how-to-check-the-configuration)

---

#### Configuration at startup

**[:arrow_up: Configuration](#configuration)**

1. Node reads `env/apps/<app>/.env` with the `--env-file` flag before any app code runs, so the [tracer and the logger](#observability-at-startup), which start before Nest, already see their variables.
2. The app's `ConfigSetupModule` reads the same file again (`.env.test` when `NODE_ENV=test`) and checks every variable with a Joi schema.
3. If the check fails, startup fails with `Config validation error:` and a list of all the errors at once, not just the first one. Nest writes this error itself, in its own console format rather than through pino, and the process exits with code 1.
4. The values that pass are already converted to their types: `PORT` is a number, `DATABASE_LOGGING` is `true` or `false`. The global `ConfigService` hands them out.

The `ConfigSetupModule` of `staff-app`:

```ts
// apps/staff-app/src/app/setup/config/config-setup.module.ts
import { ConfigModule, type ConfigModuleOptions } from '@nestjs/config';
import Joi from 'joi';
import type { DynamicModule } from '@nestjs/common';

import { ConfigSchema, EnvHelper } from '@acme-libs/config';
import { AppNameEnum } from '@acme-libs/kernel';

export class ConfigSetupModule {
  public static async forRoot(): Promise<DynamicModule> {
    const envFilePath = EnvHelper.appEnvFilePaths(AppNameEnum.STAFF_APP);
    const options: ConfigModuleOptions = {
      isGlobal: true,
      envFilePath,
      validationSchema: Joi.object({
        ...ConfigSchema.APP,
        ...ConfigSchema.DATABASE,
        ...ConfigSchema.REDIS,
        ...ConfigSchema.QUEUE,
        ...ConfigSchema.CREDENTIALS,
        ...ConfigSchema.HTTP,
        ...ConfigSchema.OBSERVABILITY,
      }),
    };

    return await ConfigModule.forRoot(options);
  }
}
```

Variables that aren't in the schema don't get in the way: the check lets them through.

---

#### Where the values come from

**[:arrow_up: Configuration](#configuration)**

Each app has its own files in `env/apps/<app>/`:

| File           | When it's read                     | In git |
| -------------- | ---------------------------------- | ------ |
| `.env.example` | never, it's a template for `.env`  | yes    |
| `.env`         | local runs, Compose and production | no     |
| `.env.test`    | e2e (`NODE_ENV=test`)              | yes    |

If a variable is set both in the process environment and in the file, the environment wins. So a value from the orchestrator or `docker run --env` overrides the file without touching it.

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    F["the app's .env"] -- "node --env-file:<br/>only what's not<br/>in the environment" --> PE["process environment"]
    O["orchestrator,<br/>docker run --env"] --> PE
    PE --> TR["tracer and logger<br/>start before Nest"]
    F -- "ConfigSetupModule<br/>reads it again" --> J["Joi schema"]
    PE -- "the environment<br/>wins over the file" --> J
    J -- "errors" --> X["Config validation error,<br/>exit with code 1"]
    J -- "typed values" --> CS["ConfigService"]
```

---

#### Config schema

**[:arrow_up: Configuration](#configuration)**

Shared variables are grouped into `ConfigSchema` fragments (`libs/config/src/schema/config.schema.ts`), and each app builds its schema from them and adds its own variables:

| Fragment | What's in it | `staff-app` | `customer-app` | `processor-app` |
| --- | --- | --- | --- | --- |
| `APP` | `NODE_ENV`, `PORT`, `API_PREFIX`, `API_USE_API_REFERENCE` | yes | yes | yes |
| `DATABASE` | `DATABASE_*` | yes | yes | yes |
| `REDIS` | `REDIS_*` | yes | yes | yes |
| `QUEUE` | `QUEUE_PREFIX`, `ENQUEUE_RETRY_ATTEMPTS` | yes | yes | yes |
| `CREDENTIALS` | `JWT_*`, `AUTH_ARGON2_*` | yes | yes | no |
| `HTTP` | `HTTP_*`, `THROTTLE_*` | yes | yes | yes |
| `OBSERVABILITY` | `LOG_LEVEL`, `OTEL_*` | yes | yes | yes |
| its own |  | none | `CACHE_TTL_MS_DEFAULT` | `IDEMPOTENCY_KEY_TTL_HOURS`, `IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES` |

What each variable does is in the settings of its section: [Authorization](#auth-settings), [Database](#database-settings), [Cache](#cache-settings), [Queues](#queue-settings), [Observability](#observability-settings), [HTTP](#http-settings).

Besides the format, the schema also checks how variables relate:

- `API_USE_API_REFERENCE` can only be `false` when `NODE_ENV=production`.
- `LOG_LEVEL` can only be `trace`, `debug` or `info` when `NODE_ENV=production`. `Joi.override` replaces the list of allowed values instead of adding to it.
- `JWT_SECRET` can't be a secret from the `.env.example` of `staff-app` or `customer-app` when `NODE_ENV=production`. Locally and in tests those work as they are.
- `AUTH_ARGON2_MEMORY_COST` has to be at least `AUTH_ARGON2_PARALLELISM × 8`.

All four checks live right in the fragments:

```ts
// libs/config/src/schema/config.schema.ts
import Joi from 'joi';

export class ConfigSchema {
  public static readonly APP: Joi.SchemaMap = {
    NODE_ENV: Joi.string().valid('development', 'production', 'test').required(),
    PORT: Joi.number().port().min(1).required(),
    API_PREFIX: Joi.string()
      .pattern(/^[a-z0-9-]+$/)
      .required(),
    API_USE_API_REFERENCE: Joi.boolean()
      .when('NODE_ENV', { is: 'production', then: Joi.valid(false) })
      .required(),
  };
  /*...*/
  private static readonly EXAMPLE_JWT_SECRETS = [
    'customer-e2e-secret-at-least-32-characters',
    'e2e-secret-at-least-32-characters-long',
  ];
  public static readonly CREDENTIALS: Joi.SchemaMap = {
    JWT_SECRET: Joi.string()
      .min(32)
      .when('NODE_ENV', {
        is: 'production',
        then: Joi.invalid(...ConfigSchema.EXAMPLE_JWT_SECRETS),
      })
      .messages({
        'any.invalid': '{{#label}} is the published secret of .env.example: set your own',
      })
      .required(),
    JWT_EXPIRES_IN: Joi.string()
      .pattern(/^[1-9]\d*[smhdwy]$/)
      .required(),
    AUTH_ARGON2_MEMORY_COST: Joi.number()
      .integer()
      .min(
        Joi.ref('AUTH_ARGON2_PARALLELISM', {
          adjust: (parallelism: number) => parallelism * 8,
        }),
      )
      .messages({
        'number.min':
          '{{#label}} must be at least {{AUTH_ARGON2_PARALLELISM * 8}}: 8 KiB per lane of AUTH_ARGON2_PARALLELISM',
      })
      .required(),
    /*...*/
  };
  /*...*/
  public static readonly OBSERVABILITY: Joi.SchemaMap = {
    LOG_LEVEL: Joi.string()
      .valid('trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent')
      .when('NODE_ENV', {
        is: 'production',
        then: Joi.valid(Joi.override, 'trace', 'debug', 'info'),
      })
      .required(),
    /*...*/
  };
}
```

There's one optional variable, `OTEL_DIAG_LOG_LEVEL`. An empty string is a value, not a missing one: `HTTP_CORS_ORIGINS`, `DATABASE_SSL_CA` and `REDIS_TLS_CA` are required but can be empty.

---

#### How code reads the values

**[:arrow_up: Configuration](#configuration)**

- Shared libs (`libs/database`, `libs/cache`, `libs/http` and others) take their variables from `ConfigService` with `getOrThrow`.
- App modules and core modules don't see `ConfigService`, and the architecture lint forbids it. A module declares its own token in `infrastructure/config/tokens` (like `LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN`), and `infrastructure/config/<module>-config.provider.ts` binds it to the variable with `ConfigValueProvider.provide`. The settings of a processor lie next to it, in `presentation/config`: that's how the key purge gets its lifetimes.
- The adapter that needs the value injects the token, so the cases know nothing about settings. No part of the module except the provider knows the variable's name.
- `ConfigValueProvider` only takes variables from `IConfigValueProperties` (`libs/config`), which lists each one with its type. A typo in the name won't pass `typecheck`.

Here's the whole path of `REDIS_COMMAND_TIMEOUT_MS` in the ledger core module: the token, the provider, the adapter, and the list of variables the provider can take.

```ts
// core/modules/src/ledger/infrastructure/config/tokens/ledger-core-redis-command-timeout-ms.token.ts
export const LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN = Symbol(
  'LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN',
);
```

```ts
// core/modules/src/ledger/infrastructure/config/ledger-core-config.provider.ts
import type { FactoryProvider } from '@nestjs/common';

import { ConfigValueProvider } from '@acme-libs/config';

import { LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from './tokens/ledger-core-redis-command-timeout-ms.token';

export const LedgerCoreConfigRedisCommandTimeoutMsProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
    configProperty: 'REDIS_COMMAND_TIMEOUT_MS',
  });
```

```ts
// core/modules/src/ledger/infrastructure/queue/ledger-core-queue.adapter.ts
import { Inject } from '@nestjs/common';

import { DeadlineHelper } from '@acme-libs/toolkit';
import type { ILedgerAppendQueuePayload, ILedgerCorePort } from '@acme-core/contracts/ledger';

import { LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from '../config/tokens/ledger-core-redis-command-timeout-ms.token';

export class LedgerCoreQueueAdapter implements ILedgerCorePort {
  /*...*/
  constructor(
    /*...*/
    @Inject(LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN)
    private readonly enqueueTimeoutMs: number,
    /*...*/
  ) {}
  /*...*/
  private async add(ledgerRecord: ILedgerAppendQueuePayload): Promise<void> {
    /*...*/
    await DeadlineHelper.race(
      /*...*/
      {
        timeoutMs: this.enqueueTimeoutMs,
        message: `Enqueue timed out after ${this.enqueueTimeoutMs} ms`,
      },
    );
    /*...*/
  }
}
```

```ts
// libs/config/src/provider/config-value-properties.interface.ts
export interface IConfigValueProperties {
  CACHE_TTL_MS_DEFAULT: number;
  ENQUEUE_RETRY_ATTEMPTS: number;
  IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES: number;
  IDEMPOTENCY_KEY_TTL_HOURS: number;
  REDIS_COMMAND_TIMEOUT_MS: number;
}
```

---

#### Migrations and scripts config

**[:arrow_up: Configuration](#configuration)**

Migrations and `scripts/node/admin-create.ts` run without Nest. They read `env/migrations/.env` (`.env.test` for migrations when `NODE_ENV=test`) and check their own Joi schema at the top of the file: migrations need only `DATABASE_*`, and the admin script also needs `AUTH_ARGON2_*`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Here the check stops at the first error.

---

#### How to add a variable

**[:arrow_up: Configuration](#configuration)**

1. Add it to the schema: to a `ConfigSchema` fragment if every app needs it, or to the `ConfigSetupModule` of the apps that read it. With `.required()` and no default.
2. Put it in those apps' `.env.example` and `.env.test`, in the same place of both, and in your own `.env`.
3. If an app module or a core module reads it, add it with its type to `IConfigValueProperties`, declare a [token](#how-code-reads-the-values) in the module's `infrastructure/config/tokens` and a provider in `infrastructure/config`, and list the provider in the module root.
4. If a shared lib reads it, take it with `ConfigService.getOrThrow`.
5. Add it to the settings table of the README section it belongs to.

If the variable didn't make it into the schema of every app that mounts the module, e2e will catch it: each suite builds the whole `AppModule`, and the provider fails on `getOrThrow`.

**[:grey_question: Task index](#task-index)**

---

#### How to check the configuration

**[:arrow_up: Configuration](#configuration)**

- Comment out any required variable in `env/apps/staff-app/.env` and run `yarn start:dev:staff-app`: startup fails with `Config validation error:` and the variable's name.
- Set `PORT=abc` and `JWT_SECRET=short` at the same time: the error lists both.
- Start with a variable from the environment on top of the file, like `LOG_LEVEL=debug yarn start:dev:staff-app`: `debug` lines show up in the log.

**[:grey_question: Task index](#task-index)**

---

---

### API

**[:arrow_up: Mechanisms](#mechanisms)**

Each app has its own API under the `/api` prefix. The description of every route, with request bodies, responses and error codes, is in the app's own API reference, and to hit the routes by hand, the Posting collections in `.http/` come in handy.

1. [Which routes there are](#which-routes-there-are)
2. [API reference](#api-reference)
3. [The `.http/` collections](#the-http-collections)
4. [Requests with curl](#requests-with-curl)
5. [Route table in e2e](#route-table-in-e2e)
6. [How to add a route](#how-to-add-a-route)
7. [How to check the API](#how-to-check-the-api)

---

#### Which routes there are

**[:arrow_up: API](#api)**

`staff-app` is the staff API. Which permission each route needs is in [Staff permissions](#staff-permissions).

| Prefix                     | What's there                                            |
| -------------------------- | ------------------------------------------------------- |
| `auth`                     | login and the current staff user                        |
| `access/permissions`       | the list of permission codes                            |
| `access/roles`             | roles and their permissions                             |
| `access/users`             | staff users: list, read, create, roles, disable, enable |
| `catalog/products`         | products: create, update, publish, archive, tags        |
| `sales/orders`             | the orders of all customers and their tags              |
| `warehouse/product-stocks` | the stock on hand of a product and restocking it        |
| `ledger/entries`           | the ledger entries                                      |
| `queues`                   | queues, failed jobs, retrying and deleting them         |
| `tools/notes`              | staff notes on any subject and their revisions          |
| `tools/tags`               | tags                                                    |
| `health`                   | liveness and readiness                                  |

`customer-app` is the customer API. Only registration, login and health are open without a token; the catalog needs a login too:

| Prefix | What's there |
| --- | --- |
| `auth` | registration, login and the current customer |
| `catalog/products` | published products, newest first |
| `orders` | placing an order with an idempotency key, your orders, and one order with its products |
| `health` | liveness and readiness |

`processor-app` exposes only `GET /api/health` and `GET /api/health/ready`.

---

#### API reference

**[:arrow_up: API](#api)**

- The page is `/api/reference` in each app, like <http://localhost:3000/api/reference>. Scalar renders it from the OpenAPI document that `@nestjs/swagger` builds from the controller and DTO decorators at startup.
- `API_USE_API_REFERENCE=true` turns it on. In production, the config schema allows only `false`, so the API description won't get out.
- In `staff-app` and `customer-app`, the document has bearer auth: take the `accessToken` from the login response and paste it into Scalar, and requests from the page go with the token.
- `ApiDocument.create` from `libs/openapi` builds the document and adds the statuses a route can get, unless the route describes them itself: 400 `VALIDATION_FAILED` for a route with path params, query or a body, 401 for a route behind a token, 403 for a route with a permission and 429 for every route. A route with a permission also carries its code in the `x-permission` field and says `Needs the permission <code>.` in its description.
- Every response lists the `x-correlation-id` and `X-RateLimit-*` headers. A 429, a 503 error and a 409 `IDEMPOTENCY_KEY_IN_FLIGHT` also list `Retry-After`. A route with `If-Match` or `Idempotency-Key` adds the header's own codes to its 400.
- Every route's default response is an error in the [common format](#error-format). Each status lists its codes in the `code` enum, and `details` names the DTO of each code that has one and is `null` for the rest.
- The page has its own [CSP policy](#cors-and-security-headers): the Scalar script and fonts load from a CDN, so without internet in the browser the page won't open.

---

#### The `.http/` collections

**[:arrow_up: API](#api)**

`.http/` has three Posting collections for checking the apps by hand, one per app, and `.http/dev.env` with the app addresses. The requests expect the [seed](#test-data): bring up the test infrastructure, load the seed and [start the apps](#start). Then open a collection:

```bash
posting --collection .http/staff-app --env .http/dev.env
```

The other two are `.http/customer-app` and `.http/processor-app`.

How a collection is laid out:

- The folder is the route, named after the module and the controller method: `staff-app/catalog/product/update` holds the requests of `PATCH /api/catalog/products/:productId`.
- One file is one case. Its name says what it checks, like `Stale If-Match`, and the file name is the same name in kebab case.
- The description says what the request sends. `Expect:` is the answer on a fresh seed, the lines after it say what a second send or the next request shows, and `User:` is whose token goes with the request.
- If a request needs another one first, its description names it.

Write requests change the data, so a second send can get another answer: a second create of the same tag gets 409. `yarn test:e2e:infra:reseed` brings the seed back, and you don't need to stop the apps for it. Only restart `processor-app` afterwards, or the [scheduled jobs](#scheduled-jobs) stop running.

You don't need to log in. The `setup` script of a request, like `scripts.py:as_editor`, signs an HS256 token of a seed user (`sub`, `aud`, `iat`) with `JWT_SECRET` from `env/apps/<app>/.env` and puts it into the `token` variable. This way you also get tokens no login gives out: of a disabled user, with forged role claims, or for the audience of the other app. The `auth/login` requests save a real token to the `access_token` variable, and `auth/me/token-from-the-login` sends it.

---

#### Requests with curl

**[:arrow_up: API](#api)**

You can send the same requests with curl. Here the tokens come from a real login of seed users, so the passwords below only work with the test data. `jq` pulls `accessToken` out of the response. Login is limited to `THROTTLE_AUTH_LIMIT` requests per `THROTTLE_AUTH_TTL_MS` from one IP (10 a minute in the examples), so it's better to get the tokens once and keep them in shell variables:

```bash
ACME_STAFF=http://localhost:3000/api
ACME_CUSTOMER=http://localhost:3001/api

ACME_EDITOR_TOKEN=$(curl -s -X POST "$ACME_STAFF/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"editor@example.com","password":"editor-password-please-change"}' \
  | jq -r .accessToken)

ACME_VIEWER_TOKEN=$(curl -s -X POST "$ACME_STAFF/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"viewer@example.com","password":"viewer-password-please-change"}' \
  | jq -r .accessToken)

ACME_ANN_TOKEN=$(curl -s -X POST "$ACME_CUSTOMER/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"ann@example.com","password":"ann-password-please-change"}' \
  | jq -r .accessToken)
```

`editor@example.com` can update products, restock and read the ledger, `viewer@example.com` only reads, queues included, and `ann@example.com` is a customer. A staff token lives 12 hours, a customer token 7 days (in the examples). The curl commands in the "How to check …" sections use these variables.

---

#### Route table in e2e

**[:arrow_up: API](#api)**

The first e2e suite of each app (`apps/<app>/test/app/app.e2e-spec.ts`) reads the controllers of the running app and checks:

- the list of all routes and the access to each: `public`, `authenticated` or a permission code;
- which DTOs validate each route's path params, query and body;
- that no response in the app's OpenAPI document has an array as its body.

A new route, a dropped permission or a forgotten DTO breaks this suite until the table in it is fixed by hand. That way any change to the API surface shows up in the diff.

---

#### How to add a route

**[:arrow_up: API](#api)**

1. In the module's controller (`presentation/<module>.controller.ts`), add a method with `@Get`, `@Post` and so on, like `ProductController.publish` in [Product feature walkthrough](#product-feature-walkthrough). The controller already has `@ApiTags`, which puts the route in the right group of the reference.
2. [Lock it down](#how-to-protect-a-route): `@RequiresPermission(<code>)` in `staff-app`, nothing in `customer-app` (a token is needed by default), or `@Public()`.
3. Describe the [input](#input-validation) with DTOs in `presentation/dto` using `class-validator` and `@ApiProperty`, and the response with a DTO using `@ApiProperty({ readOnly: true })`. Every array of a response is `readonly`.
4. Describe the route for the reference: `@ApiOperation({ summary })`, `@ApiOkResponse` or `@ApiCreatedResponse` with the response type, and `@ApiErrorResponses` with the [module's codes](#how-to-return-your-own-error). The summary starts with one verb: `List`, `Read`, `Create`, `Update`, `Replace`, `Delete`, or the action of the path. If the route reads `If-Match` or `Idempotency-Key`, add `@ApiIfMatchHeader()` or `@ApiIdempotencyKeyHeader()`.
5. Fix the route table in `app.e2e-spec.ts`, write the route's e2e and add the cases worth checking by hand to `.http/`.

**[:grey_question: Task index](#task-index)**

---

#### How to check the API

**[:arrow_up: API](#api)**

1. Open <http://localhost:3000/api/reference>: all the `staff-app` routes are there, grouped by tag.
2. Send a staff login from the reference, paste the `accessToken` into Scalar's auth and send `GET /api/auth/me`. You get the current staff user.
3. The same through the collection `.http/staff-app/auth/login/editor.posting.yaml` or curl:

   ```bash
   curl -s -X POST "$ACME_STAFF/auth/login" \
     -H 'Content-Type: application/json' \
     -d '{"email":"editor@example.com","password":"editor-password-please-change"}'

   curl -s "$ACME_STAFF/auth/me" \
     -H "Authorization: Bearer <accessToken from the response>"
   ```

**[:grey_question: Task index](#task-index)**

---

---

---

## Security

**[:arrow_up: Contents](#contents)**

Everything that protects the apps and the data: protecting login from brute force, how many requests can be sent, what the browser may do with responses, what reaches neither the client app nor the logs, and what to set up in production.

1. [Brute-force protection](#brute-force-protection)
2. [Login doesn't reveal whether a user exists](#login-doesnt-reveal-whether-a-user-exists)
3. [Passwords](#passwords)
4. [Throttling](#throttling)
5. [CORS and security headers](#cors-and-security-headers)
6. [What stays inside](#what-stays-inside)
7. [Security in production](#security-in-production)
8. [How to check security](#how-to-check-security)

---

---

### Brute-force protection

**[:arrow_up: Security](#security)**

Login is the main brute-force target: people guess the password for a known email or look for which emails are registered. Several measures work against that at once:

- **A strict auth limit on login and registration.** At most `THROTTLE_AUTH_LIMIT` requests per `THROTTLE_AUTH_TTL_MS` from one IP (10 a minute in the examples); over that, 429 with `Retry-After-auth`. This limit counts on top of the [default one](#throttling).
- **A slow hash.** [Passwords](#passwords) are stored as argon2id hashes. Guessing through the API is held back mainly by the limit: the time of one check, tens to hundreds of milliseconds, barely slows an attacker down. The hash is there in case the database itself leaks: then passwords get guessed offline, on GPUs, at billions of attempts a second. Argon2id needs `AUTH_ARGON2_MEMORY_COST` of memory for every attempt (about 19 MiB in the examples), and a GPU has thousands of cores but little memory for each, so it can compute only a few such hashes in parallel.
- **The same answer.** An unknown email and a wrong password give the [same 401](#login-doesnt-reveal-whether-a-user-exists) in the same time.
- **A long password.** On [customer registration](#customer-registration), a password shorter than 12 characters isn't accepted, and the same goes for a new staff user and the first administrator.
- **A bounded hash queue.** A flood of logins won't eat the memory and CPU: at most `AUTH_ARGON2_MAX_CONCURRENCY` hashes are computed at once, and the rest wait or get 503.

---

---

### Login doesn't reveal whether a user exists

**[:arrow_up: Security](#security)**

The same response code for an unknown email and a wrong password (401 `AUTH_INVALID_CREDENTIALS`) isn't enough. An argon2 password check is slow on purpose, tens to hundreds of milliseconds. If the server answered 401 right away for an unknown email without touching argon2, the answer for an unknown email would come back noticeably faster than for an existing one with a wrong password. From that difference you could go through a list of addresses and find out who's registered.

So login always checks the password, even when there's no user:

1. The login case looks the user up by email. Not found: there's no password hash (`null`).
2. Before any "does the user exist" check, the case calls the password check and passes it that hash or `null`.
3. `CredentialsPasswordHasherAdapter` in `libs/credentials` takes a dummy hash (`dummyHash`) instead of `null` and actually checks the sent password against it. The dummy hash is argon2 of a fixed string, computed once at startup with the same `AUTH_ARGON2_*` settings, so checking against it costs as much as checking against a real one.
4. The result for the dummy hash is always `false`, even if the password happened to match that string: the adapter only says "valid" if the hash was a real one.
5. Only then does the case look at whether the user was found and the password is right, and in both cases it throws the same error.

Here's the login case of `customer-app` and the password check it reaches through its port:

```ts
// apps/customer-app/src/features/auth/application/cases/auth-login.case.ts
import { EmailValue } from '@acme-core/domain/account';

import { AuthInvalidCredentialsException, AuthUserDisabledException } from '../../domain';
import type { IAuthLoginCommand, IAuthLoginView } from '../types';

export class AuthLoginCase {
  /*...*/
  public async execute(command: IAuthLoginCommand): Promise<IAuthLoginView> {
    const { email, password } = command;
    const customerEmail = EmailValue.create(email);
    const customer = customerEmail && (await this.repository.findByEmail(customerEmail.address));
    const passwordHash = customer?.passwordHash ?? null;
    const isPasswordValid = await this.credentials.verifyPassword({ passwordHash, password });

    if (!customer) {
      this.logger.warn('Login failed: unknown email');

      throw new AuthInvalidCredentialsException();
    }

    const { id: customerId, isActive } = customer;

    if (!isPasswordValid) {
      this.logger.warn({ customerId }, 'Login failed: wrong password');

      throw new AuthInvalidCredentialsException();
    }

    if (!isActive) {
      throw new AuthUserDisabledException(customerId);
    }

    const accessToken = await this.credentials.issueAccessToken(customerId);

    this.logger.info({ id: customerId }, 'Customer logged in');

    return { accessToken };
  }
}
```

```ts
// libs/credentials/src/infrastructure/password-hasher/credentials-password-hasher.adapter.ts
import { verify } from 'argon2';

import type { ICredentialsVerifyPasswordCommand } from '@acme-libs/contracts/credentials';

import type { ICredentialsPasswordHasherPort } from '../../outbound';

export class CredentialsPasswordHasherAdapter implements ICredentialsPasswordHasherPort {
  /*...*/
  private static readonly DUMMY_PASSWORD = 'dummy-password-of-an-unknown-user';
  /*...*/
  private async verifyHash(command: ICredentialsVerifyPasswordCommand): Promise<boolean> {
    const { passwordHash, password } = command;
    const checkedHash = passwordHash ?? (await this.dummyHash);

    try {
      const isPasswordValid = await verify(checkedHash, password);

      return isPasswordValid && passwordHash !== null;
    } catch {
      return false;
    }
  }
}
```

```mermaid
---
config:
  flowchart:
    minNodeWidth: 220
    wrappingWidth: 220
---
flowchart TD
    R["POST /api/auth/login"] --> TH{{"auth limit<br/>not exceeded?"}}
    TH -- no --> E429["429"]
    TH -- yes --> F["look up the user<br/>by email"]
    F --> V["argon2: the user's hash<br/>or dummyHash"]
    V --> D{{"user found and<br/>password right?"}}
    D -- no --> E401["401, one response<br/>for both cases"]
    D -- yes --> A{{"user active?"}}
    A -- no --> E403["403"]
    A -- yes --> TOK["token"]
```

In the end both cases go through the same steps: a database query, one argon2 check through the same semaphore and the same 401 response. Only the log lines differ (`Login failed: unknown email` and `Login failed: wrong password`), and only the server sees them.

A disabled user gets 403 instead of 401, but only with the right password. So only someone who already knows the password learns that.

---

---

### Passwords

**[:arrow_up: Security](#security)**

Passwords are hashed with argon2id using the `AUTH_ARGON2_*` settings. Hashing is slow and memory-hungry on purpose, so there are at most `AUTH_ARGON2_MAX_CONCURRENCY` hashes at once, and the rest wait in a queue. Whoever waits longer than `AUTH_ARGON2_QUEUE_TIMEOUT_MS` gets 503 "Too many password checks at once, retry later" with `Retry-After: 1`. That way a burst of logins doesn't eat all of the process's memory and CPU.

```ts
// libs/credentials/src/infrastructure/password-hasher/credentials-password-hasher.adapter.ts
import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash } from 'argon2';

import { Semaphore } from '@acme-libs/toolkit';
import type { ICredentialsVerifyPasswordCommand } from '@acme-libs/contracts/credentials';

import { CredentialsPasswordHasherOptions } from './credentials-password-hasher.options';
import type { ICredentialsPasswordHasherPort } from '../../outbound';

export class CredentialsPasswordHasherAdapter implements ICredentialsPasswordHasherPort {
  /*...*/
  constructor(config: ConfigService) {
    this.options = new CredentialsPasswordHasherOptions(config);
    this.semaphore = new Semaphore({
      maxConcurrency: config.getOrThrow<number>('AUTH_ARGON2_MAX_CONCURRENCY'),
      queueTimeoutMs: config.getOrThrow<number>('AUTH_ARGON2_QUEUE_TIMEOUT_MS'),
      onQueueTimeout: () =>
        new ServiceUnavailableException('Too many password checks at once, retry later'),
    });
    this.dummyHash = hash(CredentialsPasswordHasherAdapter.DUMMY_PASSWORD, this.options);
  }

  public async hash(password: string): Promise<string> {
    return await this.semaphore.run(() => hash(password, this.options));
  }

  public async verify(command: ICredentialsVerifyPasswordCommand): Promise<boolean> {
    return await this.semaphore.run(() => this.verifyHash(command));
  }
  /*...*/
}
```

If you change `AUTH_ARGON2_*` in `staff-app`, set the same ones in `env/migrations/.env`: the first administrator's password is hashed with them.

---

---

### Throttling

**[:arrow_up: Security](#security)**

- Every route is limited to `THROTTLE_LIMIT` requests per `THROTTLE_TTL_MS` (300 a minute in the examples). [Login](#login) and registration get their own, stricter auth limit, `THROTTLE_AUTH_*`, on top of that.
- There's one counter per "route + client IP" pair. 300 a minute is per route, not for the whole API.
- The window is fixed: the first request opens it for `THROTTLE_TTL_MS`, and when it's over, the counter starts again.
- The app finds the client's IP using `HTTP_TRUSTED_PROXIES`. [Security in production](#security-in-production) explains how to set it.
- The counters live in Redis under `throttle:<app>:<hash>` keys, so all copies of an app count together, and each app counts on its own: logins to `staff-app` don't use up the limit of `customer-app`.
- Responses carry `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`, and the login routes also get the same ones with an `-auth` suffix.
- Over the limit, you get 429 `TOO_MANY_REQUESTS` and a `Retry-After` header (`Retry-After-auth` for the auth limit): how many seconds until the window ends.
- If Redis is down, requests go through with no limit, and a warning goes to the log. The API shouldn't fail because of a counter.

The two limits are two named throttlers, `default` and `auth`, and the auth one is skipped on every route without `@AuthThrottle()`. The counter is a Lua script in Redis: the first request sets the window's lifetime, and the window doesn't move after that.

```ts
// libs/http/src/throttle/throttle-setup.module.ts
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import type { ThrottlerModuleOptions } from '@nestjs/throttler';

import type { Maybe } from '@acme-libs/toolkit';

import { ThrottleMetadataKeyEnum } from './throttle-metadata-key.enum';
import { ThrottleRedisStorage } from './throttle-redis.storage';

export class ThrottleSetupModule {
  /*...*/
  private static options(
    config: ConfigService,
    reflector: Reflector,
    storage: ThrottleRedisStorage,
  ): ThrottlerModuleOptions {
    const isOutsideAuth = (context: ExecutionContext): boolean => {
      const metadataTargets = [context.getHandler(), context.getClass()];
      const isAuth = reflector.getAllAndOverride<Maybe<boolean>>(
        ThrottleMetadataKeyEnum.AUTH,
        metadataTargets,
      );

      return isAuth !== true;
    };

    const ttl = config.getOrThrow<number>('THROTTLE_TTL_MS');
    const limit = config.getOrThrow<number>('THROTTLE_LIMIT');
    const authTtl = config.getOrThrow<number>('THROTTLE_AUTH_TTL_MS');
    const authLimit = config.getOrThrow<number>('THROTTLE_AUTH_LIMIT');

    return {
      storage,
      throttlers: [
        { name: 'default', ttl, limit },
        { name: 'auth', ttl: authTtl, limit: authLimit, skipIf: isOutsideAuth },
      ],
    };
  }
}
```

```ts
// libs/http/src/throttle/throttle-redis.storage.ts
import type { OnApplicationShutdown } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';

export class ThrottleRedisStorage implements ThrottlerStorage, OnApplicationShutdown {
  private static readonly KEY_PREFIX = 'throttle:';
  private static readonly INCREMENT_SCRIPT = [
    "local hits = redis.call('INCR', KEYS[1])",
    "if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
    "return { hits, redis.call('PTTL', KEYS[1]) }",
  ].join('\n');
  /*...*/
  public async increment(
    key: string,
    ttl: number,
    limit: number,
  ): ReturnType<ThrottlerStorage['increment']> {
    try {
      const evalReply = await this.redis.eval(
        ThrottleRedisStorage.INCREMENT_SCRIPT,
        1,
        `${ThrottleRedisStorage.KEY_PREFIX}${this.appName}:${key}`,
        ttl,
      );
      const [totalHits, ttlMs] = evalReply as [number, number];
      const timeToExpire = Math.ceil(ttlMs / 1000);
      const isBlocked = totalHits > limit;

      return {
        totalHits,
        timeToExpire,
        isBlocked,
        timeToBlockExpire: isBlocked ? timeToExpire : 0,
      };
    } catch (error) {
      this.logger.warn(
        { err: error },
        'Throttle counter is unavailable, the request passes unlimited',
      );

      return { totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 };
    }
  }
  /*...*/
}
```

---

---

### CORS and security headers

**[:arrow_up: Security](#security)**

We protect against attacks through the user's browser: another site, open in the same tab or the next one, reads our API's responses; an API response gets opened or embedded as a page to run a script slipped into it or to trick the user into clicking a button; an unencrypted request gets intercepted on the way and the response swapped.

The browser itself provides the protection here: it limits what a page may load, embed and read. CORS and the security headers are settings for that protection: the server puts them in the response, and the browser uses them to decide what to allow and what to block. That's why they do nothing for `curl`, Postman or another server: there's nobody there to protect.

**Origin** is the scheme, host and port of a page's address: `https://app.example.com`. If even one of them differs, it's another origin: `http://app.example.com`, `https://admin.example.com` and `https://app.example.com:8443` are three different ones.

**CORS** (Cross-Origin Resource Sharing). A page in the browser is HTML plus the JavaScript running on it; that JavaScript can send HTTP requests itself with `fetch`. By default the browser doesn't let it read responses from another origin: otherwise the code of any site you opened could go to our API through your browser and read the responses. For example, to a `staff-app` that's open only inside the company network: it can't be reached from outside, but the browser of an employee who opened some other site is inside.

- The browser sends the request with an `Origin` header that says where the page is from. For requests with `Authorization`, a JSON body or methods like `PUT`, it first asks for permission with a separate `OPTIONS` request (preflight).
- If the origin is in `HTTP_CORS_ORIGINS`, the app answers with `Access-Control-Allow-Origin` for that origin and the list of allowed methods, and the browser lets the request through and hands the response to the script.
- If the origin isn't on the list or the list is empty, there are no CORS headers in the response at all. The server may still answer, but the browser won't hand the response to the page's script.
- Besides the body, a script from another origin sees only the basic response headers. The template opens more: [`x-correlation-id`](#correlation-id), `Retry-After` and `Retry-After-auth`, and `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` with and without the `-auth` suffix, so a client app in the browser can show the error id, knows how long to wait after a 429 or a 503 and sees how many requests it has left.
- Cookies and credentials aren't allowed and aren't needed: the token goes in the `Authorization` header, and the client app puts it there itself. With cookies it would be different: the browser attaches a cookie to every request to its domain automatically, no matter which page sent the request. A malicious site can hold a hidden form with `action="https://staff.example.com/api/catalog/products/101/archive"` and submit it from a script as soon as a staff user opens the page. The browser attaches the session cookie, and the server archives the product on the staff user's behalf. CORS doesn't help here: it keeps the response from being read, but a form request goes out without a preflight and runs. This attack is called CSRF (Cross-Site Request Forgery). The browser never fills in the `Authorization` header by itself, and another site's page has no token, so it can't send a request on the user's behalf.

The CORS settings live in one middleware:

```ts
// libs/http/src/security/http-cors.middleware.ts
import { ConfigService } from '@nestjs/config';
import cors from 'cors';
import type { NestMiddleware } from '@nestjs/common';

import { CORRELATION_ID_HEADER } from '@acme-libs/observability';

export class HttpCorsMiddleware implements NestMiddleware {
  private static readonly EXPOSED_HEADERS = [
    CORRELATION_ID_HEADER,
    'Retry-After',
    'Retry-After-auth',
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
    'X-RateLimit-Limit-auth',
    'X-RateLimit-Remaining-auth',
    'X-RateLimit-Reset-auth',
  ];
  /*...*/
  constructor(config: ConfigService) {
    const originsValue = config.getOrThrow<string>('HTTP_CORS_ORIGINS');
    const origins = originsValue.split(',').filter((origin) => origin !== '');
    const origin = origins.length > 0 ? origins : false;

    this.handler = cors({ origin, exposedHeaders: HttpCorsMiddleware.EXPOSED_HEADERS });
  }
  /*...*/
}
```

```mermaid
sequenceDiagram
    participant P as Page app.example.com
    participant B as Browser
    participant A as staff-app
    P->>B: fetch PUT with Authorization
    B->>A: OPTIONS, Origin app.example.com
    alt origin is in HTTP_CORS_ORIGINS
        A-->>B: Access-Control-Allow-Origin and methods
        B->>A: PUT with Authorization
        A-->>B: response with Access-Control-Allow-Origin
        B-->>P: response
    else origin isn't in the list
        A-->>B: response without CORS headers
        B-->>P: CORS error, the script doesn't get the response
    end
```

How to set `HTTP_CORS_ORIGINS` is in [Security in production](#security-in-production).

**helmet** is a middleware package that sets a bunch of security headers. It was written for Express and works the same on the Node adapter. In the template it's on for every route, and the CSP policy and the frame ban are our own, stricter than the defaults. This is an API, not pages, so as little as possible is allowed:

| Header | Value | What the browser does |
| --- | --- | --- |
| `Content-Security-Policy` | `default-src 'none'; frame-ancestors 'none'` | if the response does get opened as a page, it won't load or run any script, style or image in it, and won't let it be embedded in another site's page |
| `X-Frame-Options` | `DENY` | the same about frames for older browsers: the response can't be shown inside another site's page, which is what clickjacking is built on |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | once it gets this header over HTTPS, for a year it goes to the domain and its subdomains only over HTTPS, even if you type `http://`. Intercepting the first unencrypted request and swapping the response no longer works |
| `X-Content-Type-Options` | `nosniff` | trusts `Content-Type` and doesn't guess the type from the content: JSON with a piece of HTML in it won't become a page or a script |
| `X-Powered-By` | removed | some servers put their name there, Express puts `Express`; without it, nobody outside sees what the server runs on, and it's harder to pick a known vulnerability |

helmet sets the other headers with its own defaults. Here are our settings and where helmet gets plugged in:

```ts
// libs/http/src/security/http-security-setup.module.ts
import { RequestMethod, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import helmet, { type HelmetOptions } from 'helmet';

import { HttpCorsMiddleware } from './http-cors.middleware';

export class HttpSecuritySetupModule implements NestModule {
  private static readonly HELMET_OPTIONS: HelmetOptions = {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
    frameguard: { action: 'deny' },
  };
  /*...*/
  public configure(consumer: MiddlewareConsumer): void {
    const headers = helmet(HttpSecuritySetupModule.HELMET_OPTIONS);

    consumer
      .apply(headers, HttpCorsMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
```

CSP (Content Security Policy) is exactly that list of where a page may load scripts, styles, fonts and images from. The browser blocks everything not on it, so a script injected into the page won't run. The API reference page has its own policy: unlike API responses, it needs more. The Scalar script may load from `cdn.jsdelivr.net`, fonts from `fonts.scalar.com`, and the inline script with the document runs only if it carries the nonce, a random string the server makes fresh for each response. [In production](#security-in-production) the reference is off entirely.

---

---

### What stays inside

**[:arrow_up: Security](#security)**

From the client app:

- Any unexpected exception: a bug in the code, a database that's down, a timeout. The client app gets 500 and the same body, whatever happened:

  ```json
  {
    "statusCode": 500,
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Internal Server Error",
    "details": null
  }
  ```

  The exception text and the stack go only to the log. To find this error there, the client app has the `x-correlation-id` response header.

- A MySQL unique key violation the code didn't catch itself is 409 `CONFLICT` with the text `Resource already exists`.

From the logs:

- The `Authorization`, `Cookie` and `Set-Cookie` headers are cut from the [request log](#logs) entirely.
- The global filter logs every error response: method, URL, status, request body, response body and the original exception. 4xx are warnings, 5xx are errors. Request body fields with `password`, `email`, `secret` or `token` in the name, in any letter case, are replaced with `[REDACTED]` at any depth: `newPassword` is masked too.
- A MySQL error is logged without the SQL, its parameters and the text from MySQL: for a duplicate key that text holds the value itself, like `Duplicate entry 'ann@example.com' for key 'customer.uq_customer_email'`. What stays is the type, the stack, `code`, `errno`, `sqlState` and a message made of the error code and the name of the key, column or constraint: `ER_DUP_ENTRY on customer.uq_customer_email`. This goes for every error logged as `err`, in all three apps.
- If a client app sends something that isn't a UUID in [`x-correlation-id`](#correlation-id), the app makes its own id and writes only the length of what came in to the warning, not the value itself.

The logger config cuts the headers from the request log and hands every error to `ErrorSerializerHelper`:

```ts
// libs/observability/src/logger/logger-setup.config.ts
import type { Params } from 'nestjs-pino';
import type { SerializedError } from 'pino';
import type { Options } from 'pino-http';

import type { AppNameEnum } from '@acme-libs/kernel';

import { ErrorSerializerHelper } from './error-serializer.helper';

export class LoggerSetupConfig implements Params {
  /*...*/
  constructor(appName: AppNameEnum) {
    /*...*/
    const baseOptions: Options = {
      /*...*/
      serializers: { err: (error: SerializedError) => ErrorSerializerHelper.serialize(error) },
      redact: {
        paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
        remove: true,
      },
    };
    /*...*/
  }
}
```

The helper recognizes a MySQL error by its `sqlMessage` field and leaves other errors as they are:

```ts
// libs/observability/src/logger/error-serializer.helper.ts
import type { SerializedError } from 'pino';

interface ISerializedQueryError {
  type: string;
  message: string;
  stack: string;
  code: unknown;
  errno: unknown;
  sqlState: unknown;
}

export class ErrorSerializerHelper {
  private static readonly SUBJECT_PATTERNS = [
    /for (?:key|column) '([^']+)'(?: at row \d+)?$/,
    /^Cannot (?:add or update a child|delete or update a parent) row: .*CONSTRAINT `([^`]+)`/,
  ];

  public static serialize(error: SerializedError): SerializedError | ISerializedQueryError {
    if (typeof error.sqlMessage !== 'string') {
      return error;
    }

    const { type, code, errno, sqlState } = error as SerializedError & ISerializedQueryError;
    const message = ErrorSerializerHelper.describe(String(code), error.sqlMessage);
    const stack = error.stack.replaceAll(error.message, () => message);

    return { type, message, stack, code, errno, sqlState };
  }

  private static describe(code: string, sqlMessage: string): string {
    for (const pattern of ErrorSerializerHelper.SUBJECT_PATTERNS) {
      const subject = pattern.exec(sqlMessage)?.[1];

      if (subject !== undefined) {
        return `${code} on ${subject}`;
      }
    }

    return code;
  }
}
```

The rest comes from the global filter: it turns any exception into an `HttpException`, masks the request body for the log, logs the error and answers.

```ts
// libs/http/src/filters/http-exception.filter.ts
import {
  Catch,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';

import { RequestBodyHelper } from './request-body.helper';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  /*...*/
  public catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const http = host.switchToHttp();
    const request = http.getRequest<{ body?: unknown }>();
    const answered = HttpExceptionFilter.toHttpException(exception);
    const status = answered.getStatus();
    const body = HttpExceptionFilter.toBody(answered);
    const cause = answered === exception ? {} : { err: exception };
    const details = {
      method: httpAdapter.getRequestMethod(request) as string,
      url: httpAdapter.getRequestUrl(request) as string,
      status,
      request: RequestBodyHelper.mask(request.body),
      response: body,
      ...cause,
    };

    if (status >= HttpExceptionFilter.SERVER_ERROR_STATUS) {
      this.logger.error(details, 'Response with error');
    } else {
      this.logger.warn(details, 'Response with error');
    }

    const response: unknown = http.getResponse();

    if (HttpExceptionFilter.asksToRetry(body)) {
      httpAdapter.setHeader(
        response,
        HttpExceptionFilter.RETRY_AFTER_HEADER,
        HttpExceptionFilter.RETRY_AFTER_SECONDS,
      );
    }

    httpAdapter.reply(response, body, status);
  }

  private static toHttpException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }

    if (MysqlErrorHelper.isDuplicateKey(exception)) {
      return new ConflictException(HttpExceptionFilter.DUPLICATE_KEY_MESSAGE);
    }

    return new InternalServerErrorException();
  }
  /*...*/
}
```

```ts
// libs/http/src/filters/request-body.helper.ts
export class RequestBodyHelper {
  private static readonly MASKED_FIELD = /password|email|secret|token/i;
  private static readonly MASK = '[REDACTED]';

  public static mask(body: unknown): unknown {
    if (Array.isArray(body)) {
      return body.map((item) => RequestBodyHelper.mask(item));
    }

    if (typeof body !== 'object' || body === null) {
      return body;
    }

    const maskedEntries = Object.entries(body as Record<string, unknown>).map(([field, value]) => [
      field,
      RequestBodyHelper.MASKED_FIELD.test(field)
        ? RequestBodyHelper.MASK
        : RequestBodyHelper.mask(value),
    ]);

    return Object.fromEntries(maskedEntries);
  }
}
```

---

---

### Security in production

**[:arrow_up: Security](#security)**

The production variables themselves are listed in [Production env files](#production-env-files). Here's what affects security:

- `NODE_ENV=production` and `API_USE_API_REFERENCE=false`: the config schema won't let you turn the API reference on in production.
- `JWT_SECRET` of at least 32 characters, different in `staff-app` and `customer-app`: a token of one app won't work in the other. The config schema refuses the secrets from `.env.example` in production.
- The app and migration containers run as the `node` user, not root. Env files are mounted into them read-only.
- In Compose, every port is published only on `127.0.0.1`, the apps included. [With Compose](#with-compose) covers how to open an app to other machines.
- [CI](#ci) checks the dependencies for known vulnerabilities on every push.
- After creating the first administrator, remove `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `env/migrations/.env`.

`DATABASE_SSL_CA` and `REDIS_TLS_CA` turn on an encrypted connection (TLS) to MySQL and Redis. They hold the path to the certificate authority file the app uses to check that it's talking to the real server; an empty value means a connection without TLS. You need them when the database or Redis is hosted by a cloud provider that only accepts TLS: get the file from the provider, mount it into the containers and put its path here. The migrations connect to the database too, so `DATABASE_SSL_CA` goes into `env/migrations/.env` as well.

With `DATABASE_SSL_CA`, the apps, the migrations and the creation of the first administrator also check the MySQL server name: `DATABASE_HOST` has to match a name in the server's certificate, otherwise the connection fails with `Hostname/IP does not match certificate's altnames`. Put a host name there, not an IP address: for an IP address, `mysql2` compares the certificate with the name `localhost`, so even a certificate issued for that address is rejected.

Without `DATABASE_SSL_CA`, the apps, the migrations, the creation of the first administrator and the e2e seed let `mysql2` ask MySQL for its public key (`allowPublicKeyRetrieval`). MySQL needs it when a user logs in for the first time after the server starts: the password goes over encrypted with this key. Without TLS, anyone between the app and MySQL can swap the key and read the password, so a connection without TLS is only for a closed network, such as the one Compose creates.

For example, with the files mounted at `/app/certs/`:

```dotenv
DATABASE_SSL_CA=/app/certs/mysql-ca.pem
REDIS_TLS_CA=/app/certs/redis-ca.pem
```

With Compose, mount the folder with the files into every app and into `migrations` in `docker-compose.yml`, next to the env file:

```yaml
volumes:
  - type: bind
    source: ./certs
    target: /app/certs
    read_only: true
```

The `acme` user of the compose file has every privilege on `acme_db`. If you'd rather narrow the apps down to `SELECT`, `INSERT`, `UPDATE` and `DELETE`, create a separate user for them, put it in `DATABASE_USER` and `DATABASE_PASSWORD` of the three app files, and keep `acme` in `env/migrations/.env`, since the migrations change the schema:

```sql
CREATE USER 'acme_app'@'%' IDENTIFIED BY '<password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON acme_db.* TO 'acme_app'@'%';
```

`HTTP_TRUSTED_PROXIES` lists your proxies in front of the app (a load balancer, nginx and so on): IP addresses, subnets, or the words `loopback`, `linklocal` and `uniquelocal`, comma-separated. For a request from one of them the app takes the client IP from the `X-Forwarded-For` header, and the request limits are counted per client IP. Leave a proxy out, and the app takes it for the client, so all users behind it share one limit; list an address a client can reach the app from, and that client can fake its IP in `X-Forwarded-For` and bypass the limit. A number or `true` isn't accepted: the app won't start. For example:

| Value        | Setup                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| empty        | the app faces the internet directly                                          |
| `loopback`   | nginx on the same machine, the app without Docker                            |
| `172.20.0.1` | nginx on the same machine, the app in Compose: the gateway of `acme_backend` |
| `10.0.0.0/8` | a load balancer in a private network                                         |

For a client app in the browser served from another origin, list that origin in `HTTP_CORS_ORIGINS`, for example `https://app.example.com`, or several separated by commas. Left empty, the browser refuses every request from another origin.

---

---

### How to check security

**[:arrow_up: Security](#security)**

With the [Posting collections](#the-http-collections) in `.http/` or curl (variables from [Requests with curl](#requests-with-curl)):

- `.http/staff-app/health/liveness/security-headers.posting.yaml` shows the security headers. `cors-preflight` and `origin-outside-http-cors-origins` need `HTTP_CORS_ORIGINS=https://app.example.test` in `env/apps/staff-app/.env`.

  ```bash
  curl -s -D - -o /dev/null "$ACME_STAFF/health"

  curl -s -D - -o /dev/null -X OPTIONS "$ACME_STAFF/health" \
    -H 'Origin: https://app.example.test' \
    -H 'Access-Control-Request-Method: GET'

  curl -s -D - -o /dev/null "$ACME_STAFF/health" \
    -H 'Origin: https://evil.example.test'
  ```

- Send `.http/staff-app/auth/login/wrong-password.posting.yaml` more than `THROTTLE_AUTH_LIMIT` times within `THROTTLE_AUTH_TTL_MS`, and you get a 429 with `Retry-After-auth`.

  ```bash
  for i in $(seq 1 11); do
    curl -s -o /dev/null -w '%{http_code}\n' -X POST "$ACME_STAFF/auth/login" \
      -H 'Content-Type: application/json' \
      -d '{"email":"editor@example.com","password":"wrong-password-123"}'
  done
  ```

- Token and permission checks are in [How to check authorization](#how-to-check-authorization).

**[:grey_question: Task index](#task-index)**

---

---

---

## Task index

**[:arrow_up: Contents](#contents)**

The "how to do" and "how to check" recipes spread across the sections, in one list. What to do about common failures is in [When something doesn't work](#when-something-doesnt-work).

| Task | Section |
| --- | --- |
| **Do** |  |
| [Start a project from the template](#how-to-start-a-project-from-the-template) | [Getting started](#getting-started) |
| [Remove the reference domain](#remove-the-reference-domain) | [Getting started](#getting-started) |
| [Add a route test](#how-to-add-a-route-test) | [Tests](#tests) |
| [Walk through the domain by hand](#how-to-walk-through-the-domain-by-hand) | [Reference domain](#reference-domain) |
| [Add a feature](#how-to-add-a-feature) | [Architecture](#architecture) |
| [Return your own error](#how-to-return-your-own-error) | [HTTP](#http) |
| [Protect a route](#how-to-protect-a-route) | [Authorization](#authorization) |
| [Add a table](#how-to-add-a-table) | [Database and transactions](#database-and-transactions) |
| [See the SQL](#how-to-see-the-sql) | [Database and transactions](#database-and-transactions) |
| [Add idempotency to a route](#how-to-add-idempotency-to-a-route) | [Idempotency](#idempotency) |
| [Add your own cache](#how-to-add-your-own-cache) | [Caching](#caching) |
| [Add a queue of your own](#how-to-add-a-queue-of-your-own) | [Queues](#queues) |
| [Log and trace your own code](#how-to-log-and-trace-your-own-code) | [Observability](#observability) |
| [Add a variable](#how-to-add-a-variable) | [Configuration](#configuration) |
| [Add a route](#how-to-add-a-route) | [API](#api) |
| **Check** |  |
| [Check the tests](#how-to-check-the-tests) | [Tests](#tests) |
| [Check the architecture](#how-to-check-the-architecture) | [Architecture](#architecture) |
| [Check HTTP](#how-to-check-http) | [HTTP](#http) |
| [Check authorization](#how-to-check-authorization) | [Authorization](#authorization) |
| [Check idempotency](#how-to-check-idempotency) | [Idempotency](#idempotency) |
| [Check the cache](#how-to-check-the-cache) | [Caching](#caching) |
| [Check the queues](#how-to-check-the-queues) | [Queues](#queues) |
| [Check observability](#how-to-check-observability) | [Observability](#observability) |
| [Check the configuration](#how-to-check-the-configuration) | [Configuration](#configuration) |
| [Check the API](#how-to-check-the-api) | [API](#api) |
| [Check security](#how-to-check-security) | [Security](#security) |
