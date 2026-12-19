import '../../support/lint';

describe('the database lib', () => {
  it.each(['nestjs-cls', 'nestjs-pino'])(
    'the database lib may NOT import %s — the local-storage lib owns the async context',
    async (source) => {
      await expect({
        file: 'libs/database/src/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
