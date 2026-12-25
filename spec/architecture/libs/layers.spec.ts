import '../../support/lint';

describe('lib layers', () => {
  it.each([
    ['shell', 'application', '../application'],
    ['shell', 'infrastructure', '../infrastructure'],
    ['shell', 'outbound', '../outbound'],
    ['shell', 'presentation', '../presentation'],
    ['application', 'outbound', '../outbound'],
    ['infrastructure', 'outbound', '../outbound'],
    ['outbound', 'outbound', '../outbound'],
  ])('the %s of a lib MAY reach its %s', async (from, _, source) => {
    await expect({
      file: `libs/cache/src/${from}/__fixture__.ts`,
      code: `import { x } from "${source}";`,
    }).toPassArchitectureLint();
  });

  it.each([
    ['application', 'shell', '../shell/cache.module'],
    ['application', 'infrastructure', '../infrastructure'],
    ['infrastructure', 'shell', '../shell/cache.module'],
    ['infrastructure', 'application', '../application'],
    ['outbound', 'shell', '../shell/cache.module'],
    ['outbound', 'application', '../application'],
    ['outbound', 'infrastructure', '../infrastructure'],
  ])('the %s of a lib may NOT reach its %s', async (from, _, source) => {
    await expect({
      file: `libs/cache/src/${from}/__fixture__.ts`,
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it.each([
    ['cache.facade', 'application'],
    ['cache.facade', 'outbound'],
    ['cache.controller', 'application'],
  ])('a %s of a lib MAY reach its %s', async (name, layer) => {
    await expect({
      file: `libs/cache/src/presentation/__fixture__.${name}.ts`,
      code: `import { x } from "../${layer}";`,
    }).toPassArchitectureLint();
  });

  it.each([
    ['cache.facade', 'infrastructure'],
    ['cache.facade', 'shell/cache.module'],
    ['cache.controller', 'infrastructure'],
  ])('a %s of a lib may NOT reach its %s', async (name, source) => {
    await expect({
      file: `libs/cache/src/presentation/__fixture__.${name}.ts`,
      code: `import { x } from "../${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it('the application of a lib MAY import the port of the logger', async () => {
    await expect({
      file: 'libs/cache/src/application/cases/__fixture__.ts',
      code: 'import type { ILoggerPort } from "@acme-libs/contracts/observability";',
    }).toPassArchitectureLint();
  });

  it.each([
    ['application', '@nestjs/common'],
    ['application', 'nestjs-pino'],
    ['application', 'ioredis'],
    ['application', '@acme-libs/observability'],
    ['outbound', '@nestjs/common'],
    ['outbound', 'ioredis'],
  ])('the %s of a lib may NOT import %s', async (layer, source) => {
    await expect({
      file: `libs/cache/src/${layer}/__fixture__.ts`,
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['application', 'infrastructure', 'outbound'])(
    'the %s of a lib may NOT reach its presentation',
    async (from) => {
      await expect({
        file: `libs/health/src/${from}/__fixture__.ts`,
        code: 'import { x } from "../presentation";',
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it.each(['shell/health.module', 'application', 'infrastructure', 'outbound'])(
    'the presentation of a lib may NOT reach its %s',
    async (source) => {
      await expect({
        file: 'libs/health/src/presentation/__fixture__.ts',
        code: `import { x } from "../${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it('the layers of a lib part follow the same rules', async () => {
    await expect({
      file: 'libs/local-storage/src/transactional/application/__fixture__.ts',
      code: 'import { x } from "../infrastructure";',
    }).toBreakRule('boundaries/dependencies');
  });

  it.each([
    ['libs/database/src/orm/shell/__fixture__.ts', '../../naming/snake-naming.strategy'],
    ['libs/database/src/orm/infrastructure/__fixture__.ts', '../../repository/hosted.repository'],
  ])('%s MAY reach the part of its lib it is built on', async (file, source) => {
    await expect({ file, code: `import { x } from "${source}";` }).toPassArchitectureLint();
  });

  it('a shell spec MAY start the module on the real logger', async () => {
    await expect({
      file: 'libs/cache/src/shell/spec/__fixture__.spec.ts',
      code: 'import { NestFactory } from "@nestjs/core";\nimport { LoggerModule } from "nestjs-pino";',
    }).toPassArchitectureLint();
  });
});
