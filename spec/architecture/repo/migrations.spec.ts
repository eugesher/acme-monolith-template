import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('migrations (repo:migrations)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create(['core/entities/src/index.ts', 'migrations/config/data-source.ts']);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a migration MAY import the migrations config', async () => {
    await expect({
      file: 'migrations/snapshots/__fixture__.ts',
      code: 'import { x } from "../config/data-source";',
    }).toPassArchitectureLint();
  });

  it('a migration may NOT import project code — it runs under plain node', async () => {
    await expect({
      file: 'migrations/snapshots/__fixture__.ts',
      code: 'import { x } from "../../core/entities/src";',
    }).toBreakRule('boundaries/dependencies');
  });

  it.each(['dotenv', 'fs', 'joi', 'path', 'typeorm'])(
    'the migrations config MAY import %s',
    async (source) => {
      await expect({
        file: 'migrations/config/__fixture__.ts',
        code: `import x from "${source}";`,
      }).toPassArchitectureLint();
    },
  );

  it('a migration may NOT import a package outside its allowlist', async () => {
    await expect({
      file: 'migrations/snapshots/__fixture__.ts',
      code: 'import { Module } from "@nestjs/common";',
    }).toBreakRule('boundaries/dependencies');
  });
});
