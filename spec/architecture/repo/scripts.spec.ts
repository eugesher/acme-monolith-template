import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('scripts (repo:scripts)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'libs/toolkit/src/index.ts',
      'scripts/node/support/script-args.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a script MAY import its own support files', async () => {
    await expect({
      file: 'scripts/node/__fixture__.ts',
      code: 'import { x } from "./support/script-args";',
    }).toPassArchitectureLint();
  });

  it.each([
    'argon2',
    'child_process',
    'class-validator',
    'dotenv',
    'fs',
    'joi',
    'os',
    'path',
    'typeorm',
  ])('a script MAY import %s', async (source) => {
    await expect({
      file: 'scripts/node/__fixture__.ts',
      code: `import { x } from "${source}";`,
    }).toPassArchitectureLint();
  });

  it('a script may NOT import a package outside its allowlist', async () => {
    await expect({
      file: 'scripts/node/__fixture__.ts',
      code: 'import { Redis } from "ioredis";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('a script may NOT import project code', async () => {
    await expect({
      file: 'scripts/node/__fixture__.ts',
      code: 'import { x } from "../../libs/toolkit/src";',
    }).toBreakRule('boundaries/dependencies');
  });
});
