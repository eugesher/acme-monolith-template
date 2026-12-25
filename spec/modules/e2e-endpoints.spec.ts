import {
  e2eFilesOf,
  endpointViolations,
  repositoryEndpoints,
  repositorySources,
  routeHandlersOf,
  type IE2ESources,
} from '../support/modules/e2e-endpoints';

describe('e2e endpoints', () => {
  it('finds the route handlers of every controller', () => {
    const endpoints = repositoryEndpoints();

    expect(endpoints).toEqual(
      expect.arrayContaining([
        {
          controller:
            'apps/staff-app/src/features/tools/modules/tag/presentation/tag.controller.ts',
          handler: 'update',
        },
        {
          controller: 'apps/customer-app/src/features/order/presentation/order.controller.ts',
          handler: 'place',
        },
        {
          controller: 'libs/health/src/presentation/health.controller.ts',
          handler: 'liveness',
        },
      ]),
    );
  });

  it('finds every app that mounts the controller of a lib', () => {
    const apps = repositorySources.appsMounting('health');

    expect(apps).toEqual(['customer-app', 'processor-app', 'staff-app']);
  });

  it('every route handler has a case in the e2e class of its module, and the suite runs it', () => {
    expect(endpointViolations(repositoryEndpoints(), repositorySources)).toEqual([]);
  });

  describe('the rule itself', () => {
    it('takes the decorated methods of a controller as its route handlers', () => {
      const handlers = routeHandlersOf(
        'item.controller.ts',
        'class ItemController { @Get() getMany() {} @Post() create() {} private map() {} }',
      );

      expect(handlers).toEqual(['getMany', 'create']);
    });

    it.each([
      [
        'a feature',
        'apps/x/src/features/item/presentation/item.controller.ts',
        'apps/x/test/features/item/item.e2e.ts',
      ],
      [
        'a submodule of a feature group',
        'apps/x/src/features/stock/modules/item/presentation/item.controller.ts',
        'apps/x/test/features/stock/modules/item/item.e2e.ts',
      ],
    ])('mirrors the path of %s into the test of its app', (_case, controller, e2eFile) => {
      expect(e2eFilesOf(controller)).toEqual([e2eFile, 'libs/testing/src/item/item.e2e.ts']);
    });

    it.each([
      'libs/item/src/presentation/item.controller.ts',
      'libs/x/src/part/presentation/item.controller.ts',
    ])('takes the shared section alone for a controller of a lib: %s', (controller) => {
      expect(e2eFilesOf(controller)).toEqual(['libs/testing/src/item/item.e2e.ts']);
    });

    it.each([
      [
        'no e2e class',
        {},
        'apps/x/src/features/item/presentation/item.controller.ts has no apps/x/test/features/item/item.e2e.ts or libs/testing/src/item/item.e2e.ts',
      ],
      [
        'no method for the endpoint',
        {
          'apps/x/test/features/item/item.e2e.ts':
            'export class ItemE2E { public getMany(): void {} }',
        },
        'ItemE2E of apps/x/test/features/item/item.e2e.ts has no create, the endpoint of apps/x/src/features/item/presentation/item.controller.ts',
      ],
      [
        'a method without a case',
        {
          'apps/x/test/features/item/item.e2e.ts':
            'export class ItemE2E { public create(): void { describe("POST /api/items", () => {}); } }',
        },
        'ItemE2E.create has no case',
      ],
      [
        'a method the suite never runs',
        {
          'apps/x/test/features/item/item.e2e.ts':
            'export class ItemE2E { public create(): void { it("creates", () => {}); } }',
          'apps/x/test/app/app.e2e-spec.ts': 'const itemE2E = ItemE2E.of(ctx); itemE2E.getMany();',
        },
        'ItemE2E.create is never run by the suite of x',
      ],
    ])('rejects %s', (_case, files: Record<string, string>, violation) => {
      const violations = endpointViolations(
        [
          {
            controller: 'apps/x/src/features/item/presentation/item.controller.ts',
            handler: 'create',
          },
        ],
        {
          read: (file) => (file in files ? files[file] : null),
          testFiles: () => Object.keys(files),
          appsMounting: () => [],
        },
      );

      expect(violations).toEqual([violation]);
    });

    it.each([
      ['a section of the app', 'apps/x/test/features/item/item.e2e.ts'],
      ['a section shared by every app', 'libs/testing/src/item/item.e2e.ts'],
    ])('accepts an endpoint run from %s', (_case, e2eFile) => {
      const files: Record<string, string> = {
        [e2eFile]:
          'export class ItemE2E { public create(): void { it.each([1])("creates %s", () => {}); } }',
        'apps/x/test/app/app.e2e-spec.ts': 'const itemE2E = ItemE2E.of(ctx); itemE2E.create();',
      };

      const violations = endpointViolations(
        [
          {
            controller: 'apps/x/src/features/item/presentation/item.controller.ts',
            handler: 'create',
          },
        ],
        {
          read: (file) => (file in files ? files[file] : null),
          testFiles: () => Object.keys(files),
          appsMounting: () => [],
        },
      );

      expect(violations).toEqual([]);
    });

    describe('a controller of a lib', () => {
      const endpoint = {
        controller: 'libs/item/src/presentation/item.controller.ts',
        handler: 'create',
      };
      const files: Record<string, string> = {
        'libs/testing/src/item/item.e2e.ts':
          'export class ItemE2E { public create(): void { it("creates", () => {}); } }',
        'apps/x/test/app/app.e2e-spec.ts': 'const itemE2E = ItemE2E.of(ctx); itemE2E.create();',
        'apps/y/test/app/app.e2e-spec.ts': 'const itemE2E = ItemE2E.of(ctx);',
      };
      const sourcesOf = (apps: string[]): IE2ESources => ({
        read: (file) => (file in files ? files[file] : null),
        testFiles: (app) => Object.keys(files).filter((file) => file.startsWith(`apps/${app}/`)),
        appsMounting: () => apps,
      });

      it('is accepted when the suite of every app that mounts it runs the case', () => {
        const violations = endpointViolations([endpoint], sourcesOf(['x']));

        expect(violations).toEqual([]);
      });

      it('is rejected for each app that mounts it and never runs the case', () => {
        const violations = endpointViolations([endpoint], sourcesOf(['x', 'y']));

        expect(violations).toEqual(['ItemE2E.create is never run by the suite of y']);
      });

      it('is rejected when no app mounts it', () => {
        const violations = endpointViolations([endpoint], sourcesOf([]));

        expect(violations).toEqual([
          'libs/item/src/presentation/item.controller.ts is mounted by no app',
        ]);
      });
    });
  });
});
