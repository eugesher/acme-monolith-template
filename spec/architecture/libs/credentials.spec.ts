import '../../support/lint';

describe('the credentials lib', () => {
  it('the credentials lib MAY import the packages hashing and signing need', async () => {
    await expect({
      file: 'libs/credentials/src/infrastructure/password-hasher/__fixture__.ts',
      code: 'import { Injectable } from "@nestjs/common";\nimport { ConfigService } from "@nestjs/config";\nimport { JwtService } from "@nestjs/jwt";\nimport { hash } from "argon2";',
    }).toPassArchitectureLint();
  });

  it('the facade of the credentials lib MAY call the ports itself', async () => {
    await expect({
      file: 'libs/credentials/src/presentation/__fixture__.facade.ts',
      code: 'import { Inject } from "@nestjs/common";\nimport { x } from "../outbound";',
    }).toPassArchitectureLint();
  });

  it.each(['typeorm', 'nestjs-pino'])('the credentials lib may NOT import %s', async (source) => {
    await expect({
      file: 'libs/credentials/src/infrastructure/password-hasher/__fixture__.ts',
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });
});
