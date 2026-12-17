import '../../support/lint';

describe('the toolkit lib', () => {
  it('the toolkit lib MAY import crypto (BodyFingerprintHelper)', async () => {
    await expect({
      file: 'libs/toolkit/src/__fixture__.ts',
      code: 'import { createHash } from "crypto";',
    }).toPassArchitectureLint();
  });

  it('the database helpers of the toolkit MAY import typeorm (MysqlErrorHelper)', async () => {
    await expect({
      file: 'libs/toolkit/src/database/__fixture__.ts',
      code: 'import { QueryFailedError } from "typeorm";',
    }).toPassArchitectureLint();
  });

  it('the rest of the toolkit may NOT import typeorm', async () => {
    await expect({
      file: 'libs/toolkit/src/__fixture__.ts',
      code: 'import { QueryFailedError } from "typeorm";',
    }).toBreakRule('boundaries/dependencies');
  });
});
