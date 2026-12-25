import '../support/lint';

describe('the inner layers', () => {
  const CASE = 'apps/staff-app/src/features/product/application/cases/__fixture__.ts';

  it.each([
    'class X { public run(): void { this.logger.info({ id: 1 }, "Item created"); } }',
    'class X { public run(): void { this.logger.warn("Item was taken"); } }',
  ])('a case MAY log a line that is written out: %s', async (code) => {
    await expect({ file: CASE, code }).toPassArchitectureLint();
  });

  it.each([
    'class X { public run(): void { this.logger.info(this.item.toSnapshot(), "Item created"); } }',
    'class X { public run(): void { this.logger.info({ id: 1 }, this.text); } }',
    'class X { public run(): void { this.logger.error(this.text); } }',
    'class X { public run(command: object): void { this.logger.info({ ...command }, "Item created"); } }',
  ])('a case may NOT log a line that is put together elsewhere: %s', async (code) => {
    await expect({ file: CASE, code }).toBreakRule('no-restricted-syntax');
  });

  it('a case MAY take ports, cases, services and policies', async () => {
    await expect({
      file: CASE,
      code: 'interface IPort { run: () => void }export class X { constructor(private readonly port: IPort) {} }',
    }).toPassArchitectureLint();
  });

  it.each(['string', 'number', 'boolean'])('a case may NOT take a %s', async (type) => {
    await expect({
      file: CASE,
      code: `export class X { constructor(private readonly limit: ${type}) {} }`,
    }).toBreakRule('no-restricted-syntax');
  });

  it('an error of the application MAY keep a primitive', async () => {
    await expect({
      file: CASE,
      code: 'export class X extends Error { constructor(public readonly version: number) { super(); } }',
    }).toPassArchitectureLint();
  });

  it.each([
    ['application/cases', 'enqueueStock'],
    ['application/cases', 'getJobs'],
    ['domain/aggregates', 'cronPattern'],
    ['outbound/ports', 'timeoutMs'],
    ['outbound/ports', 'ITEM_REDIS_PORT'],
    ['outbound/types/queries', 'sqlFilter'],
  ])('the %s may NOT say %s', async (folder, name) => {
    await expect({
      file: `apps/staff-app/src/features/product/${folder}/__fixture__.ts`,
      code: `export const ${name} = 1;`,
    }).toBreakRule('no-restricted-syntax');
  });

  it.each(['jobless', 'subtlety', 'mySqueue'])(
    'a word that only contains one of them MAY stay: %s',
    async (name) => {
      await expect({ file: CASE, code: `export const ${name} = 1;` }).toPassArchitectureLint();
    },
  );

  it.each([
    ['apps/staff-app/src/features/product/infrastructure/queue/__fixture__.ts', 'timeoutMs'],
    ['apps/staff-app/src/features/queue/application/cases/__fixture__.ts', 'jobOfQueue'],
    ['core/modules/src/idempotency/application/cases/__fixture__.ts', 'ttlHours'],
    ['libs/cache/src/outbound/types/commands/__fixture__.ts', 'ttlMs'],
  ])('%s MAY say %s, it is what the file is about', async (file, name) => {
    await expect({ file, code: `export const ${name} = 1;` }).toPassArchitectureLint();
  });

  it('a module with a subject of its own keeps the other words out', async () => {
    await expect({
      file: 'apps/staff-app/src/features/queue/application/cases/__fixture__.ts',
      code: 'export const redisKey = 1;',
    }).toBreakRule('no-restricted-syntax');
  });
});
