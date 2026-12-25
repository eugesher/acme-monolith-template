import '../../support/lint';

describe('the local-storage lib', () => {
  it.each(['infrastructure', 'shell'])(
    'the %s of the transactional part MAY import the transaction and async context packages',
    async (layer) => {
      await expect({
        file: `libs/local-storage/src/transactional/${layer}/__fixture__.ts`,
        code: 'import { TransactionHost } from "@nestjs-cls/transactional";\nimport { ClsService } from "nestjs-cls";',
      }).toPassArchitectureLint();
    },
  );

  it('the setup of the lib MAY open the async context', async () => {
    await expect({
      file: 'libs/local-storage/src/setup/__fixture__.ts',
      code: 'import { Module } from "@nestjs/common";\nimport { ClsModule } from "nestjs-cls";',
    }).toPassArchitectureLint();
  });

  it.each(['@nestjs-cls/transactional', 'nestjs-cls'])(
    'the application of the transactional part may NOT import %s',
    async (source) => {
      await expect({
        file: 'libs/local-storage/src/transactional/application/cases/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
