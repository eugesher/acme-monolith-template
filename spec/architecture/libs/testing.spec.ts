import '../../support/lint';

describe('the testing lib', () => {
  it('the testing lib MAY reach the outbound of the cache lib for its redis token', async () => {
    await expect({
      file: 'libs/testing/src/cache/__fixture__.ts',
      code: 'import { x } from "../../../cache/src/outbound";',
    }).toPassArchitectureLint();
  });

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
