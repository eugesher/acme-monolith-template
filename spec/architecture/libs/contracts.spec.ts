import '../../support/lint';

describe('lib contracts', () => {
  it('the contracts of database MAY import typeorm — the repository host port returns its Repository', async () => {
    await expect({
      file: 'libs/contracts/src/database/__fixture__.ts',
      code: 'import type { Repository } from "typeorm";',
    }).toPassArchitectureLint();
  });

  it.each(['auth', 'cache', 'credentials'])(
    'the contracts of %s may NOT import typeorm',
    async (lib) => {
      await expect({
        file: `libs/contracts/src/${lib}/__fixture__.ts`,
        code: 'import type { Repository } from "typeorm";',
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it.each(['auth', 'cache', 'credentials', 'database', 'local-storage'])(
    'the contracts of %s MAY import the framework-free libs',
    async (lib) => {
      await expect({
        file: `libs/contracts/src/${lib}/__fixture__.ts`,
        code: 'import { x } from "../../../kernel/src";\nimport { y } from "../../../toolkit/src";\nimport { z } from "../../../domain/src";',
      }).toPassArchitectureLint();
    },
  );

  it.each([
    ['libs/contracts/src/cache/__fixture__.ts', '../../../cache/src'],
    ['libs/contracts/src/cache/__fixture__.ts', '../../../observability/src'],
    ['libs/contracts/src/cache/__fixture__.ts', '../database'],
  ])(
    '%s may NOT import %s, contracts depend on nothing but the framework-free libs',
    async (file, source) => {
      await expect({ file, code: `import { x } from "${source}";` }).toBreakRule(
        'boundaries/dependencies',
      );
    },
  );
});
