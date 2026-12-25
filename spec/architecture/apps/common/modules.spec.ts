import '../../../support/lint';
import { Scaffold } from '../../../support/scaffold';

describe('common modules (common/modules/<module>)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'apps/__common-fixture__/src/common/modules/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/shell/idempotency.module.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/application/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/domain/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/outbound/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/presentation/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/presentation/idempotency-common.facade.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/core-adapters/index.ts',
      'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/common-adapters/index.ts',
      'apps/__common-fixture__/src/common/modules/audit/index.ts',
      'apps/__common-fixture__/src/common/modules/audit/application/index.ts',
      'apps/__common-fixture__/src/common/modules/audit/outbound/index.ts',
      'apps/__common-fixture__/src/contracts/idempotency/index.ts',
      'apps/__common-fixture__/src/contracts/audit/index.ts',
      'apps/__common-fixture__/src/features/product/index.ts',
      'apps/__common-fixture__/src/features/product/infrastructure/common-adapters/index.ts',
      'apps/__common-fixture__/src/global/index.ts',
      'core/modules/src/__ledger-fixture__/index.ts',
      'core/contracts/src/__ledger-fixture__/index.ts',
      'core/entities/src/index.ts',
      'libs/cache/src/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  describe('layers', () => {
    it('a common module MAY reach its own contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
        code: 'import { x } from "../../../../contracts/idempotency";',
      }).toPassArchitectureLint();
    });

    it('common application may NOT reach its own infrastructure', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
        code: 'import { x } from "../infrastructure";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each(['domain', 'outbound/ports'])('common %s is framework-free', async (layer) => {
      await expect({
        file: `apps/__common-fixture__/src/common/modules/idempotency/${layer}/__fixture__.ts`,
        code: 'import { Injectable } from "@nestjs/common";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each(['outbound/ports', 'infrastructure/persistence'])(
      'common %s MAY reach domain — a write repository takes and answers a root',
      async (layer) => {
        await expect({
          file: `apps/__common-fixture__/src/common/modules/idempotency/${layer}/__fixture__.ts`,
          code: 'import { x } from "../../domain";',
        }).toPassArchitectureLint();
      },
    );

    it.each(['queries', 'views'])(
      'common outbound/types/%s may NOT reach domain — they speak their own words',
      async (folder) => {
        await expect({
          file: `apps/__common-fixture__/src/common/modules/idempotency/outbound/types/${folder}/__fixture__.ts`,
          code: 'import { x } from "../../../domain";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('common application MAY take the transaction port and the logger port', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
        code: 'import type { ITransactionPort } from "@acme-libs/contracts/local-storage";\nimport type { ILoggerPort } from "@acme-libs/contracts/observability";',
      }).toPassArchitectureLint();
    });

    it.each(['@nestjs/common', 'nestjs-pino'])(
      'common application may NOT import %s — a case is a plain class',
      async (source) => {
        await expect({
          file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it.each(['typeorm', '@acme-libs/contracts/database'])(
      'common infrastructure MAY import the persistence package %s',
      async (source) => {
        await expect({
          file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/persistence/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toPassArchitectureLint();
      },
    );

    it.each([
      '@acme-libs/database',
      '@nestjs-cls/transactional',
      '@nestjs-cls/transactional-adapter-typeorm',
    ])(
      'common infrastructure may NOT import %s — a repository reads tables through ORM_PORT',
      async (source) => {
        await expect({
          file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/persistence/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('common infrastructure may NOT import @nestjs/typeorm — the app setup registers the entities', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/persistence/__fixture__.ts',
        code: 'import { TypeOrmModule } from "@nestjs/typeorm";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each(['application/__fixture__.ts', 'shell/__fixture__.module.ts'])(
      'common %s may NOT import typeorm, only infrastructure talks to the database',
      async (file) => {
        await expect({
          file: `apps/__common-fixture__/src/common/modules/idempotency/${file}`,
          code: 'import { Repository } from "typeorm";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it.each(['../../../../features/product', '../../../../global'])(
      'a common module may NOT reach the app: %s',
      async (source) => {
        await expect({
          file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('common modules have no presentation/ folder', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/__fixture__.ts',
        code: 'export const orphan = 1;',
      }).toBreakRule('boundaries/no-unknown-files');
    });
  });

  describe('core from a common module', () => {
    it('the common module root may NOT reach core contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/shell/__fixture__.module.ts',
        code: 'import { x } from "../../../../../../../core/contracts/src/__ledger-fixture__";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each([
      ['application', '../../../../../../../core/modules/src/__ledger-fixture__'],
      ['infrastructure/persistence', '../../../../../../../../core/modules/src/__ledger-fixture__'],
      [
        'infrastructure/core-adapters',
        '../../../../../../../../core/modules/src/__ledger-fixture__',
      ],
    ])('common %s may NOT import a core module', async (folder, source) => {
      await expect({
        file: `apps/__common-fixture__/src/common/modules/idempotency/${folder}/__fixture__.ts`,
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    });

    it('common infrastructure/core-adapters MAY reach core contracts and their own outbound', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/core-adapters/__fixture__.ts',
        code: 'import { x } from "../../../../../../../../core/contracts/src/__ledger-fixture__";\nimport { y } from "../../outbound";',
      }).toPassArchitectureLint();
    });

    it('common infrastructure/core-adapters may NOT reach the outbound of another common module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/core-adapters/__fixture__.ts',
        code: 'import { x } from "../../../audit/outbound";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('common infrastructure outside core-adapters may NOT reach core contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/persistence/__fixture__.ts',
        code: 'import { x } from "../../../../../../../../core/contracts/src/__ledger-fixture__";',
      }).toBreakRule('boundaries/dependencies');
    });
  });

  describe('other common modules', () => {
    it('common infrastructure/common-adapters MAY reach the contracts of another common module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/common-adapters/__fixture__.ts',
        code: 'import { x } from "../../../../../contracts/audit";',
      }).toPassArchitectureLint();
    });

    it.each([
      '../../../../../../../../core/contracts/src/__ledger-fixture__',
      '../../../../../../../../core/entities/src',
    ])(
      'common infrastructure/common-adapters may NOT reach %s — it talks to the other module, not to core or its tables',
      async (source) => {
        await expect({
          file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/common-adapters/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('common infrastructure outside common-adapters may NOT reach the contracts of another module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/infrastructure/persistence/__fixture__.ts',
        code: 'import { x } from "../../../../../contracts/audit";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each([
      ['application', '../../audit'],
      ['infrastructure/persistence', '../../../audit'],
      ['infrastructure/common-adapters', '../../../audit'],
    ])('common %s may NOT import another common module', async (folder, source) => {
      await expect({
        file: `apps/__common-fixture__/src/common/modules/idempotency/${folder}/__fixture__.ts`,
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    });

    it('a common module may NOT reach the contracts of another common module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
        code: 'import { x } from "../../../../contracts/audit";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('a common module may NOT reach a layer of another common module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/application/__fixture__.ts',
        code: 'import { x } from "../../audit/application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('app contracts may NOT reach common modules', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/contracts/idempotency/__fixture__.ts',
        code: 'import { x } from "../../common/modules";',
      }).toBreakRule('boundaries/dependencies');
    });
  });

  describe('the module barrel and shell/', () => {
    it('the common/modules barrel MAY export the barrel of a module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/index.ts',
        code: 'export * from "./idempotency";',
      }).toPassArchitectureLint();
    });

    it('the common/modules barrel may NOT take a deep path into a module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/index.ts',
        code: 'export * from "./idempotency/shell/idempotency.module";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the common module barrel MAY export the nest module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/index.ts',
        code: 'export * from "./shell/idempotency.module";',
      }).toPassArchitectureLint();
    });

    it('the common module barrel may NOT export anything else', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/index.ts',
        code: 'export * from "./application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('a facade MAY reach the application layer and its own contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/idempotency-common.facade.ts',
        code: 'import { x } from "../application";\nimport { y } from "../../../../contracts/idempotency";',
      }).toPassArchitectureLint();
    });

    it.each([
      '../infrastructure',
      '../../../../../../../core/entities/src',
      '../../../../../../../libs/cache/src',
    ])('a facade may NOT reach %s', async (source) => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/idempotency-common.facade.ts',
        code: `import { x } from "${source}";`,
      }).toBreakRule('boundaries/dependencies');
    });

    it('a facade may NOT import the HTTP platform', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/idempotency-common.facade.ts',
        code: 'import { x } from "@nestjs/platform-node";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the presentation barrel of a common module MAY export the facade and nothing else', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/index.ts',
        code: 'export * from "./idempotency-common.facade";',
      }).toPassArchitectureLint();
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/presentation/index.ts',
        code: 'export * from "../application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the common module root MAY take its facade from presentation, the ports from outbound and create its cases', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/shell/__fixture__.module.ts',
        code: 'import { ApplicationProviderHelper } from "@acme-libs/observability";\nimport { x } from "../presentation";\nimport { y } from "../outbound";',
      }).toPassArchitectureLint();
    });

    it('any other file in shell/ is the composition root and MAY reach infrastructure', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/shell/__fixture__.module.ts',
        code: 'import { x } from "../infrastructure";',
      }).toPassArchitectureLint();
    });

    it('the composition root may NOT import entities — it wires them through infrastructure', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/common/modules/idempotency/shell/__fixture__.module.ts',
        code: 'import { x } from "../../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });
  });

  describe('app → common modules', () => {
    it('infrastructure/common-adapters MAY reach app contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/features/product/infrastructure/common-adapters/__fixture__.ts',
        code: 'import { x } from "../../../../contracts/idempotency";',
      }).toPassArchitectureLint();
    });

    it.each([
      [
        'apps/__common-fixture__/src/features/product/outbound/ports/__fixture__.ts',
        '../../../../contracts/idempotency',
      ],
      ['apps/__common-fixture__/src/app/shell/app.module.ts', '../../contracts/idempotency'],
    ])('%s may NOT reach app contracts', async (file, source) => {
      await expect({ file, code: `import { x } from "${source}";` }).toBreakRule(
        'boundaries/dependencies',
      );
    });

    it('infrastructure/common-adapters may NOT reach core entities — it talks to the common module, not its tables', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/features/product/infrastructure/common-adapters/__fixture__.ts',
        code: 'import { x } from "../../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('a controller MAY name the permission codes of app contracts', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/features/product/presentation/__fixture__.controller.ts',
        code: 'import { x } from "../../../contracts/idempotency";',
      }).toPassArchitectureLint();
    });

    it.each([
      [
        'apps/__common-fixture__/src/features/product/shell/__fixture__.module.ts',
        '../../../common/modules',
      ],
      [
        'apps/__common-fixture__/src/global/auth/shell/__fixture__.module.ts',
        '../../../common/modules',
      ],
    ])('the module root %s MAY mount a common module', async (file, source) => {
      await expect({ file, code: `import { x } from "${source}";` }).toPassArchitectureLint();
    });

    it.each([
      [
        'apps/__common-fixture__/src/features/product/infrastructure/common-adapters/__fixture__.ts',
        '../../../../common/modules',
      ],
      [
        'apps/__common-fixture__/src/features/product/application/cases/__fixture__.ts',
        '../../../../common/modules',
      ],
      ['apps/__common-fixture__/src/app/shell/app.module.ts', '../../common/modules/idempotency'],
      ['apps/__common-fixture__/test/app/__fixture__.e2e-spec.ts', '../../src/common/modules'],
    ])('%s may NOT mount a common module', async (file, source) => {
      await expect({ file, code: `import { x } from "${source}";` }).toBreakRule(
        'boundaries/dependencies',
      );
    });

    it('an app may NOT take a deep path into a common module', async () => {
      await expect({
        file: 'apps/__common-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../../../common/modules/idempotency/application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each([
      [
        'apps/__common-other-fixture__/src/features/product/presentation/__fixture__.controller.ts',
        '../../../../../__common-fixture__/src/contracts/idempotency',
      ],
      [
        'apps/__common-other-fixture__/src/features/product/infrastructure/common-adapters/__fixture__.ts',
        '../../../../../../__common-fixture__/src/contracts/idempotency',
      ],
      [
        'apps/__common-other-fixture__/src/features/product/shell/__fixture__.module.ts',
        '../../../../../__common-fixture__/src/common/modules',
      ],
      [
        'apps/__common-other-fixture__/test/app/__fixture__.e2e-spec.ts',
        '../../../__common-fixture__/src/contracts/idempotency',
      ],
    ])('another app (%s) may NOT reach %s', async (file, source) => {
      await expect({ file, code: `import { x } from "${source}";` }).toBreakRule(
        'boundaries/dependencies',
      );
    });
  });

  describe('core by app', () => {
    it.each([
      ['staff-app', 'features/auth'],
      ['customer-app', 'features/auth'],
      ['processor-app', 'processors/ledger-append'],
    ])('%s MAY import the port of any core module in its core adapters', async (app, unit) => {
      await expect({
        file: `apps/${app}/src/${unit}/infrastructure/core-adapters/__fixture__.ts`,
        code: 'import { LEDGER_CORE_PORT } from "@acme-core/contracts/__ledger-fixture__";',
      }).toPassArchitectureLint();
    });

    it.each([
      ['staff-app', 'features/auth'],
      ['customer-app', 'features/auth'],
      ['processor-app', 'processors/ledger-append'],
    ])('%s MAY import any core entity in its persistence', async (app, unit) => {
      await expect({
        file: `apps/${app}/src/${unit}/infrastructure/persistence/__fixture__.ts`,
        code: 'import { Customer, Product } from "@acme-core/entities";',
      }).toPassArchitectureLint();
    });

    it.each([
      ['staff-app', 'features/auth'],
      ['customer-app', 'features/auth'],
      ['processor-app', 'processors/ledger-append'],
    ])('%s MAY mount any core module', async (app, unit) => {
      await expect({
        file: `apps/${app}/src/${unit}/shell/__fixture__.module.ts`,
        code: 'import { LedgerCoreModule } from "@acme-core/modules/__ledger-fixture__";',
      }).toPassArchitectureLint();
    });
  });
});
