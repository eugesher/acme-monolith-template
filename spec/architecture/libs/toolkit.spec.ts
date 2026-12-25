import '../../support/lint';

describe('the toolkit lib', () => {
  it('the toolkit lib MAY import crypto (BodyFingerprintHelper)', async () => {
    await expect({
      file: 'libs/toolkit/src/__fixture__.ts',
      code: 'import { createHash } from "crypto";',
    }).toPassArchitectureLint();
  });

  it('the toolkit lib MAY name the port of the logger its helpers write to', async () => {
    await expect({
      file: 'libs/toolkit/src/__fixture__.ts',
      code: 'import type { ILoggerPort } from "@acme-libs/contracts/observability";',
    }).toPassArchitectureLint();
  });

  it.each(['typeorm', 'bullmq', '@nestjs/bullmq', '@nestjs/common', '@nestjs/swagger'])(
    'the toolkit lib may NOT import %s — loading a helper loads no driver and no framework',
    async (source) => {
      await expect({
        file: 'libs/toolkit/src/__fixture__.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
