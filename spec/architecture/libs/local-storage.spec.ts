import '../../support/lint';

describe('the local-storage lib', () => {
  it('the local-storage lib MAY import the transaction, async context and logging packages', async () => {
    await expect({
      file: 'libs/local-storage/src/cls/__fixture__.ts',
      code: 'import { TransactionHost } from "@nestjs-cls/transactional";\nimport { ClsService } from "nestjs-cls";\nimport { PinoLogger } from "nestjs-pino";',
    }).toPassArchitectureLint();
  });
});
