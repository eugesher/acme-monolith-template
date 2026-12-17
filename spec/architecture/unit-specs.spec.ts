import '../support/lint';
import { Scaffold } from '../support/scaffold';

describe('unit specs', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'apps/__specs-fixture__/src/features/product/infrastructure/core-adapters/product-ledger-core.adapter.ts',
      'apps/__specs-fixture__/src/features/product/infrastructure/common-adapters/product-idempotency-common.adapter.ts',
      'apps/__specs-fixture__/src/processors/catalog-events/infrastructure/core-adapters/catalog-events-ledger-core.adapter.ts',
      'apps/__specs-fixture__/src/processors/catalog-events/infrastructure/common-adapters/catalog-events-idempotency-common.adapter.ts',
      'apps/__specs-fixture__/src/common/modules/idempotency/infrastructure/core-adapters/idempotency-common-identity-core.adapter.ts',
      'apps/__specs-fixture__/src/common/modules/idempotency/infrastructure/common-adapters/idempotency-common-audit-common.adapter.ts',
      'apps/__specs-fixture__/src/global/auth/infrastructure/common-adapters/auth-global-identity-common.adapter.ts',
      'apps/__specs-fixture__/src/global/auth/infrastructure/lib-adapters/auth-global-credentials-lib.adapter.ts',
      'core/modules/src/__specs-fixture__/infrastructure/core-adapters/product-core-ledger-core.adapter.ts',
      'core/modules/src/__specs-fixture__/infrastructure/config/product-core-config.provider.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it.each([
    [
      'apps/__specs-fixture__/src/features/product/infrastructure/core-adapters',
      'product-ledger-core.adapter',
    ],
    [
      'apps/__specs-fixture__/src/features/product/infrastructure/common-adapters',
      'product-idempotency-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/processors/catalog-events/infrastructure/core-adapters',
      'catalog-events-ledger-core.adapter',
    ],
    [
      'apps/__specs-fixture__/src/global/auth/infrastructure/common-adapters',
      'auth-global-identity-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/global/auth/infrastructure/lib-adapters',
      'auth-global-credentials-lib.adapter',
    ],
    [
      'core/modules/src/__specs-fixture__/infrastructure/core-adapters',
      'product-core-ledger-core.adapter',
    ],
    ['core/modules/src/__specs-fixture__/infrastructure/config', 'product-core-config.provider'],
  ])('a spec in %s/spec MAY import its adapter %s', async (folder, adapter) => {
    await expect({
      file: `${folder}/spec/__fixture__.spec.ts`,
      code: `import { x } from "../${adapter}";`,
    }).toPassArchitectureLint();
  });

  it.each([
    [
      'apps/__specs-fixture__/src/features/product/infrastructure/core-adapters',
      'product-ledger-core.adapter',
    ],
    [
      'apps/__specs-fixture__/src/features/product/infrastructure/common-adapters',
      'product-idempotency-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/processors/catalog-events/infrastructure/core-adapters',
      'catalog-events-ledger-core.adapter',
    ],
    [
      'apps/__specs-fixture__/src/processors/catalog-events/infrastructure/common-adapters',
      'catalog-events-idempotency-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/common/modules/idempotency/infrastructure/core-adapters',
      'idempotency-common-identity-core.adapter',
    ],
    [
      'apps/__specs-fixture__/src/common/modules/idempotency/infrastructure/common-adapters',
      'idempotency-common-audit-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/global/auth/infrastructure/common-adapters',
      'auth-global-identity-common.adapter',
    ],
    [
      'apps/__specs-fixture__/src/global/auth/infrastructure/lib-adapters',
      'auth-global-credentials-lib.adapter',
    ],
    [
      'core/modules/src/__specs-fixture__/infrastructure/core-adapters',
      'product-core-ledger-core.adapter',
    ],
    ['core/modules/src/__specs-fixture__/infrastructure/config', 'product-core-config.provider'],
  ])(
    'another adapter in %s may NOT import %s — adapters do not share code',
    async (folder, adapter) => {
      await expect({
        file: `${folder}/__fixture__.ts`,
        code: `import { x } from "./${adapter}";`,
      }).toBreakRule('boundaries/dependencies');
    },
  );
});
