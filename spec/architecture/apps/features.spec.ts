import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('features', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'apps/__features-fixture__/src/contracts/ledger-append/index.ts',
      'apps/__features-fixture__/src/features/index.ts',
      'apps/__features-fixture__/src/features/product/index.ts',
      'apps/__features-fixture__/src/features/product/shell/product.module.ts',
      'apps/__features-fixture__/src/features/product/shell/product.controller.ts',
      'apps/__features-fixture__/src/features/product/domain/index.ts',
      'apps/__features-fixture__/src/features/product/domain/errors/index.ts',
      'apps/__features-fixture__/src/features/product/domain/errors/codes/product-exception-code.enum.ts',
      'apps/__features-fixture__/src/features/product/domain/errors/exceptions/product-name-invalid.exception.ts',
      'apps/__features-fixture__/src/features/product/domain/types/index.ts',
      'apps/__features-fixture__/src/features/product/domain/types/data/product-create.interface.ts',
      'apps/__features-fixture__/src/features/product/domain/models/product.model.ts',
      'apps/__features-fixture__/src/features/product/outbound/index.ts',
      'apps/__features-fixture__/src/features/product/application/index.ts',
      'apps/__features-fixture__/src/features/product/infrastructure/index.ts',
      'apps/__features-fixture__/src/features/product/infrastructure/persistence/repositories/product.repository.ts',
      'apps/__features-fixture__/src/features/product/presentation/index.ts',
      'apps/__features-fixture__/src/features/product/presentation/product.controller.ts',
      'apps/__features-fixture__/src/features/product/presentation/dto/index.ts',
      'apps/__features-fixture__/src/features/product/presentation/filters/index.ts',
      'apps/__features-fixture__/src/features/note/application/index.ts',
      'core/entities/src/index.ts',
      'libs/cache/src/index.ts',
      'libs/observability/src/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  describe('feature layers', () => {
    it('infrastructure may NOT import application', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'import { x } from "../../application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure may NOT re-export application', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'export * from "../../application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure may NOT import application dynamically', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'export const load = () => import("../../application");',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure MAY reach its own outbound', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'import { y } from "../../outbound";',
      }).toPassArchitectureLint();
    });

    it.each(['infrastructure/persistence', 'infrastructure/core-adapters', 'outbound/ports'])(
      '%s MAY reach its own domain — a port takes and gives the roots',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { x } from "../../domain";',
        }).toPassArchitectureLint();
      },
    );

    it.each(['infrastructure/cache', 'infrastructure/config'])(
      '%s may NOT reach domain — it keeps no root',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { x } from "../../domain";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it.each(['records', 'queries', 'views'])(
      'outbound/types/%s may NOT reach domain — a read speaks its own plain types',
      async (folder) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/outbound/types/${folder}/__fixture__.ts`,
          code: 'import { x } from "../../../domain";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('application MAY reach its own domain and outbound', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../domain";\nimport { y } from "../../outbound";',
      }).toPassArchitectureLint();
    });

    it('application may NOT reach infrastructure', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../infrastructure";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('application may NOT reach entities — tables are infrastructure', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the controller may NOT reach its outbound — ports belong to the application', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.controller.ts',
        code: 'import { x } from "../outbound";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('outbound/types/records MAY reach the entities — they mirror what persistence reads', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/outbound/types/records/__fixture__.ts',
        code: 'import { x } from "../../../../../../../../core/entities/src";',
      }).toPassArchitectureLint();
    });

    it('outbound/types/queries may NOT reach the core entities — a query speaks the module types', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/outbound/types/queries/__fixture__.ts',
        code: 'import { x } from "../../../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each(['commands', 'views'])(
      'outbound/types/%s may NOT reach the entities',
      async (folder) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/outbound/types/${folder}/__fixture__.ts`,
          code: 'import { x } from "../../../../../../../../core/entities/src";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('outbound/ports may NOT reach the entities', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/outbound/ports/__fixture__.ts',
        code: 'import { x } from "../../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('application may NOT use the observability lib — it logs through the logger port', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../../../../../../libs/observability/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('persistence MAY use the observability lib — a repository stores the correlation id', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/repositories/__fixture__.ts',
        code: 'import { x } from "../../../../../../../../libs/observability/src";',
      }).toPassArchitectureLint();
    });

    it('application may NOT use the cache lib — caching is an adapter behind a port', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../../../../../../libs/cache/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the controller may NOT reach infrastructure', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.controller.ts',
        code: 'import { x } from "../infrastructure";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the module root MAY see its application, its infrastructure and its controller', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../application";\nimport { y } from "../infrastructure";\nimport { z } from "./product.controller";',
      }).toPassArchitectureLint();
    });

    it('the module root MAY list the controller its presentation exports', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../presentation";',
      }).toPassArchitectureLint();
    });

    it('the module root may NOT reach into presentation', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../presentation/product.controller";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a controller in presentation MAY reach the cases, the domain, the DTOs and the filters', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/__fixture__.controller.ts',
        code: 'import { a } from "../application";\nimport { b } from "../domain";\nimport { c } from "./dto";\nimport { d } from "./filters";',
      }).toPassArchitectureLint();
    });

    it.each(['../outbound', '../infrastructure', '../shell/product.module', '.'])(
      'a controller in presentation may NOT reach %s',
      async (source) => {
        await expect({
          file: 'apps/__features-fixture__/src/features/product/presentation/__fixture__.controller.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('the presentation barrel MAY export the controller, the DTOs and the filters', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/index.ts',
        code: 'export * from "./dto";\nexport * from "./filters";\nexport * from "./product.controller";',
      }).toPassArchitectureLint();
    });

    it('a file of another kind next to the controller is an unknown file', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/__fixture__.ts',
        code: 'export const orphan = 1;',
      }).toBreakRule('boundaries/no-unknown-files');
    });

    it('the controller MAY reach its application and presentation', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.controller.ts',
        code: 'import { x } from "../application";\nimport { y } from "../presentation";',
      }).toPassArchitectureLint();
    });

    it('presentation may NOT reach application — the controller calls the cases', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/dto/__fixture__.ts',
        code: 'import { x } from "../../application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the module barrel MAY re-export its module from shell', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/index.ts',
        code: 'export * from "./shell/product.module";',
      }).toPassArchitectureLint();
    });

    it('the module barrel may NOT re-export a layer', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/index.ts',
        code: 'export * from "./application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the module root may NOT import entities — it wires them through infrastructure', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../../../../../../core/entities/src";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the module root MAY import @nestjs/common', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { Module } from "@nestjs/common";',
      }).toPassArchitectureLint();
    });

    it('the controller MAY import the HTTP and OpenAPI decorators', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.controller.ts',
        code: 'import { Controller, Get } from "@nestjs/common";\nimport { ApiOkResponse } from "@nestjs/swagger";',
      }).toPassArchitectureLint();
    });

    it.each(['application', 'domain'])(
      '%s may NOT import the OpenAPI decorators',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { ApiProperty } from "@nestjs/swagger";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('application MAY import the DI decorators of @nestjs/common', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { Inject, Injectable } from "@nestjs/common";',
      }).toPassArchitectureLint();
    });

    it('a core-adapter MAY import the DI decorators of @nestjs/common', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/core-adapters/__fixture__.ts',
        code: 'import { Inject, Injectable } from "@nestjs/common";',
      }).toPassArchitectureLint();
    });

    it('domain may NOT import @nestjs/common', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/__fixture__.ts',
        code: 'import { Injectable } from "@nestjs/common";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure MAY read tables through the repository host port', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: [
          'import { Injectable } from "@nestjs/common";',
          'import { Repository } from "typeorm";',
          'import { type IOrmPort, ORM_PORT } from "@acme-libs/contracts/database";',
        ].join('\n'),
      }).toPassArchitectureLint();
    });

    it.each(['@nestjs-cls/transactional', '@nestjs-cls/transactional-adapter-typeorm'])(
      'infrastructure may NOT import %s — a repository reads tables through ORM_PORT',
      async (source) => {
        await expect({
          file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('infrastructure may NOT import @nestjs/typeorm — the app setup registers the entities', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'import { TypeOrmModule } from "@nestjs/typeorm";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each(['application', 'domain', 'outbound/ports', 'infrastructure/queue'])(
      '%s may NOT import typeorm — tables are persistence',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { Repository } from "typeorm";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('infrastructure/queue MAY inject a Bull queue', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/queue/__fixture__.ts',
        code: [
          'import { InjectQueue } from "@nestjs/bullmq";',
          'import { Injectable } from "@nestjs/common";',
          'import type { Queue } from "bullmq";',
        ].join('\n'),
      }).toPassArchitectureLint();
    });

    it('the module root MAY register a queue through the core queues, next to the binding of its adapter', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { LedgerAppendQueue } from "@acme-core/queues";',
      }).toPassArchitectureLint();
    });

    it('infrastructure/queue MAY take the name of a core queue for InjectQueue', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/queue/__fixture__.ts',
        code: 'import { LedgerAppendQueue } from "@acme-core/queues";',
      }).toPassArchitectureLint();
    });

    it('infrastructure/queue may NOT register a queue with the queue lib', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/queue/__fixture__.ts',
        code: 'import { BullSetupModule } from "@acme-libs/queue";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure/queue may NOT reach a lib contract', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/queue/__fixture__.ts',
        code: 'import { y } from "../../../../../../../libs/contracts/src/database";',
      }).toBreakRule('boundaries/dependencies');
    });

    it.each([
      'domain/aggregates',
      'application/cases',
      'outbound/types/views',
      'infrastructure/persistence',
      'presentation/dto',
    ])('%s MAY speak the words of app contracts', async (folder) => {
      const up = '../'.repeat(folder.split('/').length + 2);

      await expect({
        file: `apps/__features-fixture__/src/features/product/${folder}/__fixture__.ts`,
        code: `import { x } from "${up}contracts/ledger-append";`,
      }).toPassArchitectureLint();
    });

    it.each(['infrastructure/core-adapters', 'infrastructure/queue'])(
      '%s may NOT reach app contracts — it speaks to the core',
      async (folder) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${folder}/__fixture__.ts`,
          code: 'import { x } from "../../../../contracts/ledger-append";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('infrastructure/common-adapters MAY reach app contracts with the DI decorators', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/common-adapters/__fixture__.ts',
        code: 'import { Inject, Injectable } from "@nestjs/common";\nimport { x } from "../../../../contracts/ledger-append";',
      }).toPassArchitectureLint();
    });

    it('presentation MAY import the request validation packages', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/dto/__fixture__.ts',
        code: 'import { IsString } from "class-validator";\nimport { plainToInstance } from "class-transformer";',
      }).toPassArchitectureLint();
    });

    it.each(['application', 'domain', 'infrastructure/persistence', 'outbound/ports'])(
      '%s may NOT import class-validator — request validation is a presentation job',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { IsString } from "class-validator";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('infrastructure/lib-adapters MAY take the credentials port — a feature signs its users in', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/lib-adapters/__fixture__.ts',
        code: 'import { Inject, Injectable } from "@nestjs/common";\nimport { CREDENTIALS_PORT } from "@acme-libs/contracts/credentials";',
      }).toPassArchitectureLint();
    });

    it('a case MAY take the credentials port as it is', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import type { ICredentialsPort } from "@acme-libs/contracts/credentials";',
      }).toPassArchitectureLint();
    });

    it.each(['infrastructure/persistence/__fixture__.ts', 'shell/__fixture__.controller.ts'])(
      '%s may NOT take the credentials port — a case or infrastructure/lib-adapters does',
      async (file) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${file}`,
          code: 'import { CREDENTIALS_PORT } from "@acme-libs/contracts/credentials";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('infrastructure/lib-adapters may NOT reach app contracts — it speaks to a lib', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/lib-adapters/__fixture__.ts',
        code: 'import { x } from "../../../../contracts/ledger-append";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('infrastructure/config MAY take the config lib, the outbound tokens and the provider type', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/config/__fixture__.ts',
        code: 'import type { FactoryProvider } from "@nestjs/common";\nimport { ConfigValueProvider } from "@acme-libs/config";\nimport { X_TOKEN } from "../../outbound";',
      }).toPassArchitectureLint();
    });

    it.each(['infrastructure/persistence', 'infrastructure/lib-adapters', 'application/cases'])(
      '%s may NOT take the config lib — a config value is bound in infrastructure/config',
      async (layer) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${layer}/__fixture__.ts`,
          code: 'import { ConfigValueProvider } from "@acme-libs/config";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it.each(['@nestjs/config', '@acme-libs/cache'])(
      'infrastructure/config may NOT take %s — it only binds config values',
      async (source) => {
        await expect({
          file: 'apps/__features-fixture__/src/features/product/infrastructure/config/__fixture__.ts',
          code: `import { x } from "${source}";`,
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('the module root MAY reach its own outbound — it lists the ports of every case', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { y } from "../outbound";',
      }).toPassArchitectureLint();
    });

    it('application MAY take the logger port', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import type { ILoggerPort } from "@acme-libs/contracts/observability";',
      }).toPassArchitectureLint();
    });

    it('the module root MAY build its cases with the provider helper and the shared ports', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { ApplicationProviderHelper } from "@acme-libs/observability";\nimport { TRANSACTION_PORT } from "@acme-libs/contracts/local-storage";\nimport { LOGGER_PORT } from "@acme-libs/contracts/observability";',
      }).toPassArchitectureLint();
    });

    it.each([
      'shell/__fixture__.module.ts',
      'application/__fixture__.ts',
      'infrastructure/persistence/__fixture__.ts',
    ])(
      'features/product/%s may NOT mount the credentials lib — the AppModule mounts it once for the app',
      async (file) => {
        await expect({
          file: `apps/__features-fixture__/src/features/product/${file}`,
          code: 'import { CredentialsModule } from "@acme-libs/credentials";',
        }).toBreakRule('boundaries/dependencies');
      },
    );

    it('the module root may NOT import a package off its allowlist', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "@nestjs/core";',
      }).toBreakRule('boundaries/dependencies');
    });
  });

  describe('layer barrels', () => {
    it('a cross-layer import may NOT skip the target layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../domain/models/product.model";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a cross-layer re-export may NOT skip the target layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'export * from "../../domain/models/product.model";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a cross-layer dynamic import may NOT skip the target layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'export const load = () => import("../../domain/models/product.model");',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a cross-layer import MAY go through the target layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/application/cases/__fixture__.ts',
        code: 'import { x } from "../../domain";',
      }).toPassArchitectureLint();
    });

    it('the src of the domain lib is not a domain layer', async () => {
      await expect({
        file: 'libs/auth/src/__fixture__.ts',
        code: 'import { x } from "../../domain/src";',
      }).toPassArchitectureLint();
    });

    it('an import inside the domain layer MAY use a direct file path', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/exceptions/__fixture__.ts',
        code: 'import { x } from "../models/product.model";',
      }).toPassArchitectureLint();
    });

    it('an import inside the infrastructure layer MAY use a direct file path', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/infrastructure/persistence/__fixture__.ts',
        code: 'import { x } from "./repositories/product.repository";',
      }).toPassArchitectureLint();
    });

    it('the module root MAY import a layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../infrastructure";',
      }).toPassArchitectureLint();
    });

    it('the module root may NOT skip a layer barrel', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../infrastructure/persistence/repositories/product.repository";',
      }).toBreakRule('no-restricted-syntax');
    });
  });

  describe('folder barrels', () => {
    it('a domain import may NOT skip the barrel of errors', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/models/__fixture__.ts',
        code: 'import { x } from "../errors/exceptions/product-name-invalid.exception";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('the domain barrel may NOT skip the barrel of errors', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/__fixture__.ts',
        code: 'export * from "./errors/codes/product-exception-code.enum";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a domain import may NOT skip the barrel of types', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/models/__fixture__.ts',
        code: 'import type { x } from "../types/data/product-create.interface";',
      }).toBreakRule('no-restricted-syntax');
    });

    it('a domain import MAY go through the barrels of errors and types', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/models/__fixture__.ts',
        code: 'import { x } from "../errors";\nimport type { y } from "../types";',
      }).toPassArchitectureLint();
    });

    it('an exception MAY reach its codes by a file path', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/domain/errors/exceptions/__fixture__.ts',
        code: 'import { x } from "../codes/product-exception-code.enum";',
      }).toPassArchitectureLint();
    });

    it('the errors folder of the HTTP lib MAY be reached by a file path', async () => {
      await expect({
        file: 'libs/http/src/__fixture__.ts',
        code: 'export * from "./errors/api-error-responses.decorator";',
      }).toPassArchitectureLint();
    });

    it('a folder of types without subfolders MAY be reached by a file path', async () => {
      await expect({
        file: 'libs/toolkit/src/replay-retry/__fixture__.ts',
        code: 'import type { x } from "../types/helper-logger.interface";',
      }).toPassArchitectureLint();
    });
  });

  describe('optional fields of a DTO', () => {
    it('a DTO may NOT import IsOptional, it lets null through', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/dto/requests/__fixture__.ts',
        code: 'import { IsOptional } from "class-validator";',
      }).toBreakRule('no-restricted-imports');
    });

    it('a DTO MAY import IsOptionalField of the HTTP lib', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/presentation/dto/requests/__fixture__.ts',
        code: 'import { IsString } from "class-validator";\nimport { IsOptionalField } from "@acme-libs/http";',
      }).toPassArchitectureLint();
    });
  });

  describe('features and apps are isolated', () => {
    it('a module may NOT reach another module of the same app', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/product/shell/__fixture__.module.ts',
        code: 'import { x } from "../../note/application";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('an app may NOT reach another app', async () => {
      await expect({
        file: 'apps/__features-other-fixture__/src/features/order/shell/__fixture__.module.ts',
        code: 'import { x } from "../../../../../__features-fixture__/src/features/product";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('bootstrap MAY mount modules through the features index', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/app/shell/app.module.ts',
        code: 'import { x } from "../../features";',
      }).toPassArchitectureLint();
    });

    it('bootstrap may NOT reach a module past the features index', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/app/shell/app.module.ts',
        code: 'import { x } from "../../features/product";',
      }).toBreakRule('boundaries/dependencies');
    });

    it('the features index MAY re-export a module root', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/index.ts',
        code: 'export * from "./product";',
      }).toPassArchitectureLint();
    });

    it('the features index may NOT re-export a layer', async () => {
      await expect({
        file: 'apps/__features-fixture__/src/features/index.ts',
        code: 'export * from "./product/application";',
      }).toBreakRule('boundaries/dependencies');
    });
  });
});
