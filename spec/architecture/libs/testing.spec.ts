import '../../support/lint';

describe('the testing lib', () => {
  it('the testing lib MAY reach the token of the Redis client of the cache lib', async () => {
    await expect({
      file: 'libs/testing/src/cache/__fixture__.ts',
      code: 'import { x } from "@acme-libs/cache/infrastructure/client/tokens/cache-redis-client.token";',
    }).toPassArchitectureLint();
  });

  it.each(['infrastructure', 'outbound'])(
    'the testing lib may NOT reach the %s of the cache lib',
    async (layer) => {
      await expect({
        file: 'libs/testing/src/cache/__fixture__.ts',
        code: `import { x } from "@acme-libs/cache/${layer}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it('the testing lib MAY import the Nest packages an e2e context compiles an app with and reads its routes from', async () => {
    await expect({
      file: 'libs/testing/src/e2e/__fixture__.ts',
      code: 'import { RequestMethod } from "@nestjs/common";\nimport { ModulesContainer, Reflector } from "@nestjs/core";\nimport { Test } from "@nestjs/testing";',
    }).toPassArchitectureLint();
  });

  it('the testing lib MAY import supertest for the e2e sections the apps share', async () => {
    await expect({
      file: 'libs/testing/src/e2e/__fixture__.e2e.ts',
      code: 'import request from "supertest";',
    }).toPassArchitectureLint();
  });
});
