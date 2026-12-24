import '../../support/lint';
import { Scaffold } from '../../support/scaffold';

describe('core domain (@acme-core/domain/<topic>)', () => {
  let scaffold: Scaffold;

  beforeAll(() => {
    scaffold = Scaffold.create([
      'core/domain/src/__fixture__/index.ts',
      'core/domain/src/__fixture__/values/fixture.value.ts',
      'core/entities/src/index.ts',
      'core/modules/src/__product-fixture__/index.ts',
    ]);
  });

  afterAll(() => {
    scaffold.remove();
  });

  it('a topic of the core domain resolves', () => {
    expect('@acme-core/domain/product').toResolve();
  });

  it('a domain layer may NOT reach a deep path into a topic', async () => {
    await expect({
      file: 'apps/staff-app/src/features/product/domain/__fixture__.ts',
      code: 'import { FixtureValue } from "@acme-core/domain/__fixture__/values/fixture.value";',
    }).toBreakRule('no-restricted-imports');
  });

  it.each([
    'apps/staff-app/src/features/product/domain/__fixture__.ts',
    'apps/staff-app/src/features/product/application/cases/__fixture__.ts',
    'apps/staff-app/src/features/product/outbound/types/views/__fixture__.ts',
    'apps/staff-app/src/features/product/infrastructure/core-adapters/__fixture__.ts',
    'apps/staff-app/src/features/product/infrastructure/persistence/__fixture__.ts',
    'apps/staff-app/src/features/product/presentation/dto/__fixture__.ts',
    'apps/processor-app/src/processors/purge/presentation/__fixture__.processor.ts',
    'core/contracts/src/__ledger-fixture__/__fixture__.ts',
    'core/entities/src/__fixture__.ts',
    'core/modules/src/__ledger-fixture__/application/__fixture__.ts',
    'core/modules/src/__ledger-fixture__/domain/__fixture__.ts',
    'core/modules/src/__ledger-fixture__/outbound/types/commands/__fixture__.ts',
    'core/modules/src/__ledger-fixture__/infrastructure/persistence/__fixture__.ts',
  ])('%s MAY speak the words of the core domain', async (file) => {
    await expect({
      file,
      code: 'import { x } from "@acme-core/domain/__fixture__";',
    }).toPassArchitectureLint();
  });

  it.each([
    'apps/staff-app/src/features/product/presentation/__fixture__.controller.ts',
    'apps/staff-app/src/features/product/shell/product.module.ts',
    'core/modules/src/__ledger-fixture__/presentation/__fixture__.facade.ts',
    'core/modules/src/__ledger-fixture__/shell/__fixture__.module.ts',
    'libs/http/src/__fixture__.ts',
    'libs/kernel/src/__fixture__.ts',
    'libs/toolkit/src/__fixture__.ts',
  ])('%s may NOT import the core domain, it carries no rule and no word of it', async (file) => {
    await expect({
      file,
      code: 'import { x } from "@acme-core/domain/__fixture__";',
    }).toBreakRule('boundaries/dependencies');
  });

  it('the core domain MAY import the domain lib', async () => {
    await expect({
      file: 'core/domain/src/email/__fixture__.ts',
      code: 'import { ValueObject } from "@acme-libs/domain";',
    }).toPassArchitectureLint();
  });

  it.each([
    'import { Product } from "@acme-core/entities";',
    'import { ProductCoreModule } from "@acme-core/modules/__product-fixture__";',
    'import { Injectable } from "@nestjs/common";',
  ])('the core domain may NOT take %s', async (code) => {
    await expect({
      file: 'core/domain/src/email/__fixture__.ts',
      code,
    }).toBreakRule('boundaries/dependencies');
  });
});
