import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('system tests (repo:test:system)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'test/system/apps/staff-app/app/__context-fixture__.ts',
      'apps/__system-fixture__/src/app/index.ts',
      'apps/__system-fixture__/src/app/shell/app.module.ts',
      'apps/__other-system-fixture__/src/app/index.ts',
      'apps/__other-system-fixture__/src/app/shell/app.module.ts',
      'apps/__system-fixture__/src/features/index.ts',
      'core/contracts/src/__ledger-fixture__/index.ts',
      'core/modules/src/__product-fixture__/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a system test MAY mount the app modules and its own context', async () => {
    await expect({
      file: 'test/system/apps/staff-app/app/__fixture__.ts',
      code: 'import { x } from "../../../../../apps/__system-fixture__/src/app";\nimport { y } from "../../../../../apps/__other-system-fixture__/src/app";\nimport { z } from "./__context-fixture__";',
    }).toPassArchitectureLint();
  });

  it('a system test may NOT reach past the app barrel into its shell', async () => {
    await expect({
      file: 'test/system/apps/staff-app/app/__fixture__.ts',
      code: 'import { x } from "../../../../../apps/__system-fixture__/src/app/shell/app.module";',
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['@nestjs/bullmq', '@nestjs/common', 'bullmq', 'ioredis', 'supertest'])(
    'a system test MAY import %s',
    async (source) => {
      await expect({
        file: 'test/system/apps/staff-app/app/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toPassArchitectureLint();
    },
  );

  it('a system test MAY read the contracts of core, to name a queue and its job', async () => {
    await expect({
      file: 'test/system/apps/staff-app/app/__fixture__.ts',
      code: 'import { x } from "@acme-core/contracts/__ledger-fixture__";',
    }).toPassArchitectureLint();
  });

  it('a system test MAY use the testing lib', async () => {
    await expect({
      file: 'test/system/apps/staff-app/app/__fixture__.ts',
      code: 'import { x } from "@acme-libs/testing";\nimport { y } from "@acme-libs/testing";',
    }).toPassArchitectureLint();
  });

  it.each(['@nestjs/testing', 'typeorm'])(
    'a system test may NOT import %s — the testing lib boots the apps',
    async (source) => {
      await expect({
        file: 'test/system/apps/staff-app/app/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it.each([
    ['the features of an app', '../../../../../apps/__system-fixture__/src/features'],
    ['a core module', '@acme-core/modules/__product-fixture__'],
  ])(
    'a system test may NOT reach %s — it enters an app through its AppModule',
    async (_, source) => {
      await expect({
        file: 'test/system/apps/staff-app/app/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
