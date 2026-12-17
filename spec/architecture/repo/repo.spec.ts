import { spawnSync } from 'child_process';
import * as path from 'path';

import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('repo', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create(['apps/__cwd-fixture__/src/main.ts']);
  });

  afterAll(() => {
    scaffold.remove();
  });

  describe('plain node files (migrations, scripts, seeds)', () => {
    it.each([
      ['migrations/snapshots/__fixture__.ts', '__dirname'],
      ['migrations/config/__fixture__.ts', '__filename'],
      ['scripts/node/__fixture__.ts', 'require'],
      ['test/infra/seed/__fixture__.ts', 'module'],
      ['scripts/node/__fixture__.ts', 'exports'],
    ])(
      '%s may NOT use the CommonJS global %s — node runs it as an ES module',
      async (file, name) => {
        await expect({ file, code: `export const x = ${name};` }).toBreakRule(
          'no-restricted-globals',
        );
      },
    );

    it('the ES module path of the file is open', async () => {
      await expect({
        file: 'migrations/config/__fixture__.ts',
        code: 'export const x = import.meta.dirname;',
      }).toPassArchitectureLint();
    });

    it.each(['joi', 'dotenv', 'typeorm'])(
      'a namespace import of the CommonJS package %s is forbidden — it has no callable members under ESM',
      async (source) => {
        await expect({
          file: 'migrations/config/__fixture__.ts',
          code: `import * as x from "${source}";`,
        }).toBreakRule('no-restricted-syntax');
      },
    );

    it.each(['path', 'node:path', 'fs/promises'])(
      'a namespace import of the node module %s is allowed',
      async (source) => {
        await expect({
          file: 'scripts/node/__fixture__.ts',
          code: `import * as x from "${source}";`,
        }).not.toBreakRule('no-restricted-syntax');
      },
    );

    it('the CommonJS globals stay open to the app code', async () => {
      await expect({
        file: 'apps/__repo-fixture__/src/main.ts',
        code: 'export const x = __dirname;',
      }).not.toBreakRule('no-restricted-globals');
    });
  });

  describe('working directory', () => {
    it.each([
      ['migrations', 'config/data-source.ts'],
      ['apps/__cwd-fixture__', 'src/main.ts'],
    ])(
      'linting from %s, as an editor does from the nearest package, classifies %s from the repo root',
      (cwd, file) => {
        const root = path.resolve(__dirname, '../../..');
        const eslint = path.join(root, 'node_modules/eslint/bin/eslint.js');

        const result = spawnSync(process.execPath, [eslint, '--max-warnings', '0', file], {
          cwd: path.join(root, cwd),
          encoding: 'utf8',
        });

        expect(result.stdout).toBe('');
        expect(result.status).toBe(0);
      },
    );
  });

  describe('unknown files', () => {
    it.each([
      'apps/__repo-fixture__/src/__fixture__.ts',
      'core/__repo-fixture__/src/__fixture__.ts',
      'libs/__repo-fixture__/__fixture__.ts',
    ])('%s matches NO pattern and fails lint', async (file) => {
      await expect({ file, code: 'export const orphan = 1;' }).toBreakRule(
        'boundaries/no-unknown-files',
      );
    });

    it('a file of a new top-level folder MAY match no pattern — only apps, core and libs need one', async () => {
      await expect({
        file: 'tools/__fixture__.ts',
        code: 'export const tool = 1;',
      }).toPassArchitectureLint();
    });

    it('an import of a file outside every pattern fails lint', async () => {
      await expect({
        file: 'apps/__repo-fixture__/src/features/product/domain/__fixture__.ts',
        code: 'import x from "../../../../../../package.json";',
      }).toBreakRule('boundaries/no-unknown-dependencies');
    });
  });
});
