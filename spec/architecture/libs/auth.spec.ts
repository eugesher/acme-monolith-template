import '../../support/lint';

describe('the auth lib', () => {
  it('the auth lib MAY import the Nest packages its guards and token check need', async () => {
    await expect({
      file: 'libs/auth/src/jwt/__fixture__.ts',
      code: 'import { Injectable } from "@nestjs/common";\nimport { ConfigService } from "@nestjs/config";\nimport { Reflector } from "@nestjs/core";\nimport { JwtService } from "@nestjs/jwt";',
    }).toPassArchitectureLint();
  });

  it('the auth lib MAY import @nestjs/swagger, so a public route needs no token in the OpenAPI document either', async () => {
    await expect({
      file: 'libs/auth/src/jwt/__fixture__.ts',
      code: 'import { applyDecorators } from "@nestjs/common";\nimport { ApiSecurity } from "@nestjs/swagger";',
    }).toPassArchitectureLint();
  });

  it.each(['typeorm', 'nestjs-pino', 'argon2'])(
    'the auth lib may NOT import %s',
    async (source) => {
      await expect({
        file: 'libs/auth/src/jwt/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
