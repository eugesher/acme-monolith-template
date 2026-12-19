import '../../support/lint';

describe('the observability lib', () => {
  it('the observability lib MAY import the logging, tracing and async context packages', async () => {
    await expect({
      file: 'libs/observability/src/correlation/__fixture__.ts',
      code: 'import { trace } from "@opentelemetry/api";\nimport { NodeSDK } from "@opentelemetry/sdk-node";\nimport { ClsServiceManager } from "nestjs-cls";\nimport { PinoLogger } from "nestjs-pino";',
    }).toPassArchitectureLint();
  });

  it.each(['@nestjs-cls/transactional', '@nestjs-cls/transactional-adapter-typeorm'])(
    'the observability lib may NOT import %s — the local-storage lib owns transactions',
    async (source) => {
      await expect({
        file: 'libs/observability/src/correlation/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
