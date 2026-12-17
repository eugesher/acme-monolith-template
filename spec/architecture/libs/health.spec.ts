import '../../support/lint';

describe('the health lib', () => {
  it('the health lib MAY import the packages its probes and cases need', async () => {
    await expect({
      file: 'libs/health/src/infrastructure/dependency-probe/__fixture__.ts',
      code: 'import { Injectable } from "@nestjs/common";\nimport { PinoLogger } from "nestjs-pino";\nimport { DataSource } from "typeorm";',
    }).toPassArchitectureLint();
  });

  it('the shell of the health lib MAY import what its controller needs: the Nest packages and the public route decorator', async () => {
    await expect({
      file: 'libs/health/src/shell/__fixture__.controller.ts',
      code: 'import { Controller, Get } from "@nestjs/common";\nimport { ApiTags } from "@nestjs/swagger";\nimport { Public } from "../../../auth/src";',
    }).toPassArchitectureLint();
  });

  it('the presentation of the health lib MAY import @nestjs/swagger for its response DTOs', async () => {
    await expect({
      file: 'libs/health/src/presentation/dto/responses/__fixture__.ts',
      code: 'import { ApiResponseProperty } from "@nestjs/swagger";',
    }).toPassArchitectureLint();
  });

  it.each([
    ['application/cases', '@nestjs/swagger'],
    ['infrastructure/dependency-probe', '@nestjs/swagger'],
    ['application/cases', '@acme-libs/auth'],
    ['presentation/dto', '@acme-libs/auth'],
  ])('the %s of the health lib may NOT import %s', async (folder, source) => {
    await expect({
      file: `libs/health/src/${folder}/__fixture__.ts`,
      code: `import { x } from "${source}";`,
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['ioredis', '@nestjs/typeorm', '@nestjs/config'])(
    'the health lib may NOT import %s',
    async (source) => {
      await expect({
        file: 'libs/health/src/infrastructure/dependency-probe/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
