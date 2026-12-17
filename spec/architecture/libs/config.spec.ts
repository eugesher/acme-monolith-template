import '../../support/lint';

describe('the config lib', () => {
  it('the config lib MAY import the Nest config packages it wraps', async () => {
    await expect({
      file: 'libs/config/src/provider/__fixture__.ts',
      code: 'import { Provider } from "@nestjs/common";\nimport { ConfigService } from "@nestjs/config";',
    }).toPassArchitectureLint();
  });

  it('the config lib MAY import fs and path to find the env files of an app', async () => {
    await expect({
      file: 'libs/config/src/env/__fixture__.ts',
      code: 'import { existsSync } from "fs";\nimport { dirname, join } from "path";',
    }).toPassArchitectureLint();
  });

  it('the config lib may NOT import dotenv — @nestjs/config loads the env files', async () => {
    await expect({
      file: 'libs/config/src/env/__fixture__.ts',
      code: 'import dotenv from "dotenv";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('the config lib MAY import joi for the schema fragments the apps assemble', async () => {
    await expect({
      file: 'libs/config/src/schema/__fixture__.ts',
      code: 'import Joi from "joi";',
    }).toPassArchitectureLint();
  });
});
