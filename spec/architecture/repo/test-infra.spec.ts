import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('test scripts (repo:test:infra)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'core/entities/src/index.ts',
      'libs/toolkit/src/index.ts',
      'test/infra/seed/support/seed-rows.ts',
      'apps/__infra-fixture__/src/app/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a seed script MAY import its own support files', async () => {
    await expect({
      file: 'test/infra/seed/__fixture__.ts',
      code: 'import { x } from "./support/seed-rows";',
    }).toPassArchitectureLint();
  });

  it.each(['fs', 'joi', 'path', 'typeorm'])('a seed script MAY import %s', async (source) => {
    await expect({
      file: 'test/infra/seed/__fixture__.ts',
      code: `import x from "${source}";`,
    }).toPassArchitectureLint();
  });

  it('a seed script MAY import dotenv — it reads env/migrations/.env.test', async () => {
    await expect({
      file: 'test/infra/seed/__fixture__.ts',
      code: 'import dotenv from "dotenv";',
    }).toPassArchitectureLint();
  });

  it.each(['../../../libs/toolkit/src', '../../../core/entities/src'])(
    'a seed script may NOT import project code (%s) — it runs under plain node',
    async (source) => {
      await expect({
        file: 'test/infra/seed/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );

  it('a seed script may NOT reach the app modules', async () => {
    await expect({
      file: 'test/infra/seed/__fixture__.ts',
      code: 'import { x } from "../../../apps/__infra-fixture__/src/app";',
    }).toBreakRule('boundaries/dependencies');
  });
});
