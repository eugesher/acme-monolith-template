import '../../support/lint';

describe('the app lib', () => {
  it.each([
    ['setup', ['cache', 'database', 'http', 'local-storage', 'observability', 'queue']],
    ['bootstrap', ['observability', 'openapi']],
  ])('the %s of the app lib may import only %j of the other libs', async (part, allowed) => {
    const libs = [
      'auth',
      'cache',
      'config',
      'credentials',
      'database',
      'health',
      'http',
      'local-storage',
      'observability',
      'openapi',
      'queue',
    ];

    const reachable = libs.filter((lib) => allowed.includes(lib));
    const unreachable = libs.filter((lib) => !allowed.includes(lib));

    for (const to of reachable) {
      await expect({
        file: `libs/app/src/${part}/__fixture__.ts`,
        code: `import { x } from "../../../${to}/src";`,
      }).toPassArchitectureLint();
    }

    for (const to of unreachable) {
      await expect({
        file: `libs/app/src/${part}/__fixture__.ts`,
        code: `import { x } from "../../../${to}/src";`,
      }).toBreakRule('boundaries/dependencies');
    }
  });

  it('the setup of the app lib MAY import the Nest packages the setup of an app takes its options and global providers from', async () => {
    await expect({
      file: 'libs/app/src/setup/__fixture__.ts',
      code: 'import type { DynamicModule } from "@nestjs/common";\nimport { APP_FILTER, APP_PIPE } from "@nestjs/core";\nimport type { TypeOrmModuleOptions } from "@nestjs/typeorm";',
    }).toPassArchitectureLint();
  });

  it.each(['@nestjs/config', 'typeorm'])('the app lib may NOT import %s', async (source) => {
    await expect({
      file: 'libs/app/src/setup/__fixture__.ts',
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it('the bootstrap of the app lib MAY import the Nest packages that set up an app', async () => {
    await expect({
      file: 'libs/app/src/bootstrap/__fixture__.ts',
      code: 'import { INestApplication } from "@nestjs/common";\nimport { ConfigService } from "@nestjs/config";\nimport { Logger } from "nestjs-pino";',
    }).toPassArchitectureLint();
  });

  it('the bootstrap of the app lib may NOT import NestFactory: main.ts creates the app', async () => {
    await expect({
      file: 'libs/app/src/bootstrap/__fixture__.ts',
      code: 'import { NestFactory } from "@nestjs/core";',
    }).toBreakRule('boundaries/dependencies');
  });
});
