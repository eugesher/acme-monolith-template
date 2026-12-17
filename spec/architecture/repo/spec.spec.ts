import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('repo specs (repo:spec)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create(['libs/toolkit/src/index.ts']);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a repo spec MAY import the spec support', async () => {
    await expect({
      file: 'spec/architecture/__fixture__.spec.ts',
      code: 'import { x } from "../support/lint";',
    }).toPassArchitectureLint();
  });

  it('a repo spec MAY drive ESLint', async () => {
    await expect({
      file: 'spec/support/__fixture__.ts',
      code: 'import { ESLint } from "eslint";',
    }).toPassArchitectureLint();
  });

  it('a repo spec may NOT import project code', async () => {
    await expect({
      file: 'spec/architecture/__fixture__.spec.ts',
      code: 'import { x } from "../../libs/toolkit/src";',
    }).toBreakRule('boundaries/dependencies');
  });
});
