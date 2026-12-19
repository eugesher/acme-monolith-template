import '../../support/lint';

describe('the queue lib', () => {
  it('the queue lib MAY import the packages Bull setup needs', async () => {
    await expect({
      file: 'libs/queue/src/bull/__fixture__.ts',
      code: 'import { BullModule } from "@nestjs/bullmq";\nimport { DynamicModule } from "@nestjs/common";\nimport { ConfigService } from "@nestjs/config";',
    }).toPassArchitectureLint();
  });

  it.each(['bullmq', 'ioredis', 'nestjs-pino'])(
    'the queue lib may NOT import %s',
    async (source) => {
      await expect({
        file: 'libs/queue/src/bull/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
