import '../support/lint';

describe('dropped promises', () => {
  const CASE = 'apps/staff-app/src/features/product/application/cases/__fixture__.ts';

  it('a call may NOT be left running with void', async () => {
    await expect({
      file: CASE,
      code: 'class X { private async announce(): Promise<void> { void this.ledger.append({}); await this.cache.invalidate(); } }',
    }).toBreakRule('no-restricted-syntax');
  });

  it('a call MAY be awaited', async () => {
    await expect({
      file: CASE,
      code: 'class X { private async announce(): Promise<void> { await this.ledger.append({}); } }',
    }).toPassArchitectureLint();
  });

  it('an entry point MAY start with void', async () => {
    await expect({
      file: 'apps/staff-app/src/main.ts',
      code: 'void (async () => { await Promise.resolve(); })();',
    }).toPassArchitectureLint();
  });
});
