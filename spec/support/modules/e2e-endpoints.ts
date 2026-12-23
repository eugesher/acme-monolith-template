import { existsSync, readdirSync, readFileSync } from 'fs';
import * as path from 'path';
import * as ts from 'typescript';

const ROOT: string = path.resolve(__dirname, '../../..');
const APPS = 'apps';
const LIBS = 'libs';
const SHARED_SECTIONS = 'libs/testing/src';
const APP_CONTROLLER =
  /^apps\/([^/]+)\/src\/(.+)\/(?:presentation|shell)\/([^/]+)\.controller\.ts$/;
const LIB_CONTROLLER = /^libs\/([^/]+)\/src\/(?:.+\/)?shell\/([^/]+)\.controller\.ts$/;
const MODULE = /\/shell\/[^/]+\.module\.ts$/;
const CASE = /\bit(\.each\([\s\S]*?\))?\(/;

export interface IEndpoint {
  controller: string;
  handler: string;
}

export interface IE2ESources {
  read: (file: string) => string | null;
  testFiles: (app: string) => string[];
  appsMounting: (lib: string) => string[];
}

function* filesUnder(relPath: string): Generator<string> {
  const entries = readdirSync(path.join(ROOT, relPath), { withFileTypes: true });

  for (const entry of entries) {
    const child = path.join(relPath, entry.name);

    if (entry.isDirectory() && entry.name !== 'node_modules') {
      yield* filesUnder(child);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      yield child;
    }
  }
}

const classOf = (file: string, code: string): ts.ClassDeclaration | undefined => {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);

  return source.statements.find(ts.isClassDeclaration);
};

const methodsOf = (declaration: ts.ClassDeclaration): ts.MethodDeclaration[] =>
  declaration.members.filter(ts.isMethodDeclaration);

export const routeHandlersOf = (file: string, code: string): string[] => {
  const declaration = classOf(file, code);
  const methods = declaration ? methodsOf(declaration) : [];

  return methods
    .filter((method) => (ts.getDecorators(method) ?? []).length > 0)
    .map((method) => method.name.getText());
};

export const e2eFilesOf = (controller: string): string[] => {
  const libMatch = LIB_CONTROLLER.exec(controller);

  if (libMatch) {
    const [, , name] = libMatch;

    return [`${SHARED_SECTIONS}/${name}/${name}.e2e.ts`];
  }

  const appMatch = APP_CONTROLLER.exec(controller);

  if (!appMatch) {
    return [];
  }

  const [, app, modulePath, name] = appMatch;

  return [
    `${APPS}/${app}/test/${modulePath}/${name}.e2e.ts`,
    `${SHARED_SECTIONS}/${name}/${name}.e2e.ts`,
  ];
};

const camelOf = (className: string): string =>
  className.charAt(0).toLowerCase() + className.slice(1);

const appsServing = (controller: string, sources: IE2ESources): string[] => {
  const [top, name] = controller.split('/');

  return top === LIBS ? sources.appsMounting(name) : [name];
};

const importsLib = (file: string, code: string, lib: string): boolean => {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);

  return source.statements.some(
    (statement) =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === `@acme-libs/${lib}`,
  );
};

const violationsOf = (endpoint: IEndpoint, sources: IE2ESources): string[] => {
  const { controller, handler } = endpoint;
  const candidates = e2eFilesOf(controller);
  const e2eFile = candidates.find((file) => sources.read(file) !== null);

  if (!e2eFile) {
    return [`${controller} has no ${candidates.join(' or ')}`];
  }

  const code = sources.read(e2eFile) ?? '';
  const declaration = classOf(e2eFile, code);
  const className = declaration?.name?.getText() ?? e2eFile;
  const method = declaration
    ? methodsOf(declaration).find((member) => member.name.getText() === handler)
    : undefined;

  if (!method) {
    return [`${className} of ${e2eFile} has no ${handler}, the endpoint of ${controller}`];
  }

  if (!CASE.test(method.getText())) {
    return [`${className}.${handler} has no case`];
  }

  const apps = appsServing(controller, sources);

  if (apps.length === 0) {
    return [`${controller} is mounted by no app`];
  }

  const call = new RegExp(`\\b${camelOf(className)}\\.${handler}\\(\\)`);
  const idle = apps.filter((app) => {
    const texts = sources.testFiles(app).map((file) => sources.read(file) ?? '');

    return !texts.some((text) => text.includes(`${className}.of(`) && call.test(text));
  });

  return idle.map((app) => `${className}.${handler} is never run by the suite of ${app}`);
};

export const endpointViolations = (endpoints: IEndpoint[], sources: IE2ESources): string[] =>
  endpoints.flatMap((endpoint) => violationsOf(endpoint, sources));

export const repositoryEndpoints = (): IEndpoint[] =>
  [...filesUnder(APPS), ...filesUnder(LIBS)]
    .filter((file) => APP_CONTROLLER.test(file) || LIB_CONTROLLER.test(file))
    .flatMap((controller) => {
      const code = readFileSync(path.join(ROOT, controller), 'utf8');

      return routeHandlersOf(controller, code).map((handler) => ({ controller, handler }));
    });

export const repositorySources: IE2ESources = {
  read: (file) =>
    existsSync(path.join(ROOT, file)) ? readFileSync(path.join(ROOT, file), 'utf8') : null,
  testFiles: (app) => [...filesUnder(`${APPS}/${app}/test`)],
  appsMounting: (lib) =>
    readdirSync(path.join(ROOT, APPS)).filter((app) =>
      [...filesUnder(`${APPS}/${app}/src`)]
        .filter((file) => MODULE.test(file))
        .some((file) => importsLib(file, readFileSync(path.join(ROOT, file), 'utf8'), lib)),
    ),
};
