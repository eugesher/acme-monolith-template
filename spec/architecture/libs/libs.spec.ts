import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('libs', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'libs/app/src/index.ts',
      'libs/auth/src/index.ts',
      'libs/cache/src/index.ts',
      'libs/config/src/index.ts',
      'libs/credentials/src/index.ts',
      'libs/database/src/index.ts',
      'libs/domain/src/index.ts',
      'libs/health/src/index.ts',
      'libs/http/src/index.ts',
      'libs/http/src/exceptions/unauthorized-http.exception.ts',
      'libs/kernel/src/index.ts',
      'libs/local-storage/src/index.ts',
      'libs/observability/src/index.ts',
      'libs/openapi/src/index.ts',
      'libs/queue/src/index.ts',
      'libs/toolkit/src/index.ts',
      'libs/contracts/src/auth/index.ts',
      'libs/contracts/src/cache/index.ts',
      'libs/contracts/src/credentials/index.ts',
      'libs/contracts/src/database/index.ts',
      'libs/contracts/src/local-storage/index.ts',
      'libs/contracts/src/observability/index.ts',
      'core/modules/src/__ledger-fixture__/index.ts',
      'apps/__libs-fixture__/src/features/product/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a lib may NOT reach core', async () => {
    await expect({
      file: 'libs/observability/src/__fixture__.ts',
      code: 'import { x } from "../../../core/modules/src/__ledger-fixture__";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('a lib may NOT reach apps', async () => {
    await expect({
      file: 'libs/observability/src/__fixture__.ts',
      code: 'import { x } from "../../../apps/__libs-fixture__/src/features/product";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('a lib MAY import its own files', async () => {
    await expect({
      file: 'libs/http/src/__fixture__.ts',
      code: 'import { x } from "./exceptions/unauthorized-http.exception";',
    }).toPassArchitectureLint();
  });

  it.each([
    ['kernel', []],
    ['toolkit', []],
    ['domain', []],
    ['auth', ['kernel', 'toolkit', 'domain']],
    ['cache/application', ['kernel', 'toolkit', 'domain']],
    ['cache/infrastructure', ['kernel', 'toolkit', 'domain', 'config']],
    ['cache/shell', ['kernel', 'toolkit', 'domain', 'observability']],
    ['config', ['kernel', 'toolkit', 'domain']],
    ['credentials/infrastructure', ['kernel', 'toolkit', 'domain']],
    ['credentials/shell', ['kernel', 'toolkit', 'domain', 'observability']],
    ['database/repository', ['kernel', 'toolkit', 'domain']],
    ['database/orm/infrastructure', ['kernel', 'toolkit', 'domain']],
    [
      'database/orm/shell',
      ['kernel', 'toolkit', 'domain', 'config', 'local-storage', 'observability'],
    ],
    ['health/infrastructure', ['kernel', 'toolkit', 'domain']],
    ['health/shell', ['kernel', 'toolkit', 'domain', 'observability']],
    ['http', ['kernel', 'toolkit', 'domain', 'config', 'database', 'observability']],
    ['local-storage/setup', ['kernel', 'toolkit', 'domain', 'observability']],
    ['local-storage/transactional/infrastructure', ['kernel', 'toolkit', 'domain']],
    ['local-storage/transactional/shell', ['kernel', 'toolkit', 'domain', 'observability']],
    ['observability', ['kernel', 'toolkit', 'domain', 'config']],
    ['openapi', ['kernel', 'toolkit', 'domain', 'http']],
    ['queue', ['kernel', 'toolkit', 'domain', 'config']],
    ['testing', ['kernel', 'toolkit', 'domain', 'app', 'openapi']],
  ])('%s may import only %j of the other libs', async (from, allowed) => {
    const libs = [
      'app',
      'auth',
      'cache',
      'config',
      'credentials',
      'database',
      'domain',
      'health',
      'http',
      'kernel',
      'local-storage',
      'observability',
      'openapi',
      'queue',
      'toolkit',
    ];

    const [own, ...folder] = from.split('/');
    const file = ['libs', own, 'src', ...folder, '__fixture__.ts'].join('/');
    const others = libs.filter((lib) => lib !== own);
    const reachable = others.filter((lib) => allowed.includes(lib));
    const unreachable = others.filter((lib) => !allowed.includes(lib));

    for (const to of reachable) {
      await expect({
        file,
        code: `import { x } from "@acme-libs/${to}";`,
      }).toPassArchitectureLint();
    }

    for (const to of unreachable) {
      await expect({ file, code: `import { x } from "@acme-libs/${to}";` }).toBreakRule(
        'boundaries/dependencies',
      );
    }
  });

  it('a lib may NOT import the testing lib outside its specs', async () => {
    await expect({
      file: 'libs/cache/src/application/__fixture__.ts',
      code: 'import { x } from "../../../testing/src";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('a feature may NOT import the testing lib outside its specs', async () => {
    await expect({
      file: 'apps/__libs-fixture__/src/features/product/application/__fixture__.ts',
      code: 'import { x } from "@acme-libs/testing";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('a spec of any layer MAY import the testing lib', async () => {
    await expect({
      file: 'libs/cache/src/application/spec/__fixture__.spec.ts',
      code: 'import { x } from "../../../../testing/src";',
    }).toPassArchitectureLint();
  });

  it.each([
    ['app', []],
    ['auth', ['auth']],
    ['cache', ['cache']],
    ['config', []],
    ['credentials', ['credentials']],
    ['database', ['database']],
    ['domain', []],
    ['health', ['cache']],
    ['http', []],
    ['kernel', []],
    ['local-storage', ['local-storage']],
    ['observability', ['observability']],
    ['openapi', []],
    ['queue', []],
    ['testing', []],
    ['toolkit', ['observability']],
  ])('%s may import only the contracts of %j', async (from, allowed) => {
    const contracts = [
      'auth',
      'cache',
      'credentials',
      'database',
      'local-storage',
      'observability',
    ];

    const reachable = contracts.filter((contract) => allowed.includes(contract));
    const unreachable = contracts.filter((contract) => !allowed.includes(contract));

    for (const to of reachable) {
      await expect({
        file: `libs/${from}/src/infrastructure/__fixture__.ts`,
        code: `import { x } from "../../../contracts/src/${to}";`,
      }).toPassArchitectureLint();
    }

    for (const to of unreachable) {
      await expect({
        file: `libs/${from}/src/infrastructure/__fixture__.ts`,
        code: `import { x } from "../../../contracts/src/${to}";`,
      }).toBreakRule('boundaries/dependencies');
    }
  });

  it.each([
    ['toolkit', '@nestjs/common'],
    ['toolkit', 'rxjs'],
    ['kernel', '@nestjs/common'],
    ['kernel', 'reflect-metadata'],
    ['kernel', 'crypto'],
    ['domain', '@nestjs/common'],
    ['domain', 'typeorm'],
    ['domain', 'crypto'],
  ])('the framework-free lib %s may NOT import %s', async (lib, source) => {
    await expect({
      file: `libs/${lib}/src/__fixture__.ts`,
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['auth', 'http', 'health', 'observability'])(
    'the %s lib may NOT import @nestjs/jwt — credentials signs and verifies tokens',
    async (lib) => {
      await expect({
        file: `libs/${lib}/src/__fixture__.ts`,
        code: 'import { JwtService } from "@nestjs/jwt";',
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
