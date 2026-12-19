import '../../support/lint';

describe('the kernel lib', () => {
  it('the kernel lib may NOT import typeorm', async () => {
    await expect({
      file: 'libs/kernel/src/__fixture__.ts',
      code: 'import { QueryFailedError } from "typeorm";',
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['nestjs-pino', '@opentelemetry/api', 'async_hooks'])(
    'the kernel lib may NOT import %s',
    async (source) => {
      await expect({
        file: 'libs/kernel/src/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
