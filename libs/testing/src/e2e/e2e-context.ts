import { getQueueToken } from '@nestjs/bullmq';
import { RequestMethod, type INestApplication, type Type } from '@nestjs/common';
import {
  METHOD_METADATA,
  PARAMTYPES_METADATA,
  PATH_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';
import { RouteParamtypes } from '@nestjs/common/enums/route-paramtypes.enum';
import { ConfigService } from '@nestjs/config';
import { MetadataScanner, ModulesContainer, Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';
import request from 'supertest';
import { DataSource } from 'typeorm';
import type { Job, Queue } from 'bullmq';
import type { IncomingMessage } from 'http';

import { AppBootstrap, AppHttpAdapter } from '@acme-libs/app';
import {
  AuthMetadataKeyEnum,
  AuthTokenAlgorithmEnum,
  type AppNameEnum,
  type AuthAudienceEnum,
} from '@acme-libs/kernel';
import { ApiDocument } from '@acme-libs/openapi';
import type { Maybe } from '@acme-libs/toolkit';

import { CACHE_REDIS_CLIENT_TOKEN } from '../cache/cache-redis-client.token';
import { OpenApiArrayHelper } from '../openapi/open-api-array.helper';
import { E2EArrayBodyRecorder } from './e2e-array-body.recorder';
import { E2EStateHelper, type IE2EState, type IE2EStateChanges } from './e2e-state.helper';
import type { IE2ERedis } from './e2e-redis.interface';

interface IE2EContextState {
  app: INestApplication;
  moduleFixture: TestingModule;
  dataSource: DataSource;
  jwtService: Maybe<JwtService>;
  rootLoggerWarn: jest.SpiedFunction<PinoLogger['warn']>;
}

type IE2EContextHandler = (...args: never[]) => unknown;

interface IE2EContextRoute {
  route: string;
  targets: [IE2EContextHandler, Type<unknown>];
  dtos: string[];
}

interface IE2EContextAnswer {
  route: string;
  status: number;
}

interface IE2EContextTimeZone {
  name: string;
  offsetsInMinutes: number[];
}

export class E2EContext {
  private _e2eContextState: Maybe<IE2EContextState>;

  public get app(): INestApplication {
    return this.e2eContextState.app;
  }

  public get moduleFixture(): TestingModule {
    return this.e2eContextState.moduleFixture;
  }

  public get dataSource(): DataSource {
    return this.e2eContextState.dataSource;
  }

  public get jwtService(): JwtService {
    const { jwtService } = this.e2eContextState;

    if (!jwtService) {
      throw new Error('The e2e context has no audience: pass it to the constructor to sign tokens');
    }

    return jwtService;
  }

  private get e2eContextState(): IE2EContextState {
    this.assertInitialized(this._e2eContextState);

    return this._e2eContextState;
  }

  constructor(
    private readonly appModule: Type<unknown>,
    public readonly appName: AppNameEnum,
    private readonly audience?: AuthAudienceEnum,
  ) {}

  public async init(): Promise<void> {
    const moduleFixture = await E2EContext.compile(this.appModule);
    const dataSource = moduleFixture.get(DataSource);
    const app = await E2EContext.start(moduleFixture, this.appName);
    const jwtService = this.audience
      ? E2EContext.jwtServiceOf(moduleFixture, this.audience)
      : undefined;
    const rootLoggerWarn = jest.spyOn(PinoLogger.root, 'warn');

    await E2EContext.connectRedis(moduleFixture);

    this._e2eContextState = { app, moduleFixture, dataSource, jwtService, rootLoggerWarn };
  }

  public async close(): Promise<void> {
    await this.app.close();
  }

  public extractRootLoggerWarnCalls(): unknown[][] {
    const { calls, contexts } = this.e2eContextState.rootLoggerWarn.mock;
    const warnings = calls.filter((_, index) => contexts[index] === PinoLogger.root);

    this.e2eContextState.rootLoggerWarn.mockClear();

    return warnings;
  }

  public async readState(): Promise<IE2EState> {
    const queuePrefix = this.moduleFixture.get(ConfigService).getOrThrow<string>('QUEUE_PREFIX');
    const redis = this.moduleFixture.get<IE2ERedis>(CACHE_REDIS_CLIENT_TOKEN);

    return await E2EStateHelper.read({ dataSource: this.dataSource, redis, queuePrefix });
  }

  public async changedSince(state: IE2EState): Promise<IE2EStateChanges> {
    const currentState = await this.readState();

    return E2EStateHelper.changes(state, currentState);
  }

  public async extractQueueData<TPayload>(name: string): Promise<TPayload[]> {
    const queue = this.moduleFixture.get<Queue<Job<TPayload>>>(getQueueToken(name));
    const jobs = await queue.getWaiting();

    await this.drainQueue(name);

    return jobs.map((job) => job.data);
  }

  public async drainQueue(name: string): Promise<void> {
    const queue = this.moduleFixture.get<Queue>(getQueueToken(name));

    await queue.drain();
  }

  public mountedRoutes(): string[] {
    return this.routes().map(({ route }) => route);
  }

  public routeDtos(): string[][] {
    return this.routes().map(({ route, dtos }) => [route, ...dtos]);
  }

  public routeAccess(): [string, string][] {
    const reflector = this.app.get(Reflector);

    return this.routes().map(({ route, targets }) => {
      const isPublic = reflector.getAllAndOverride<Maybe<boolean>>(
        AuthMetadataKeyEnum.PUBLIC,
        targets,
      );
      const permission = reflector.getAllAndOverride<Maybe<string>>(
        AuthMetadataKeyEnum.PERMISSION,
        targets,
      );

      return [route, isPublic ? 'public' : (permission ?? 'authenticated')];
    });
  }

  public async answersOf(
    accessToken: string,
    isAsked: (access: string) => boolean,
  ): Promise<IE2EContextAnswer[]> {
    const answers: IE2EContextAnswer[] = [];

    for (const [route, access] of this.routeAccess()) {
      if (isAsked(access)) {
        const [method, path] = route.split(' ');
        const verb = method.toLowerCase() as 'delete' | 'get' | 'patch' | 'post' | 'put';
        const response = await request(this.app.getHttpServer() as Parameters<typeof request>[0])
          [verb](path.replaceAll(/:\w+/g, '1'))
          .auth(accessToken, { type: 'bearer' });

        answers.push({ route, status: response.status });
      }
    }

    return answers;
  }

  public arrayResponses(): string[] {
    const document = ApiDocument.create(this.app, this.appName);

    return OpenApiArrayHelper.arrayResponses(document);
  }

  public timeZone(): IE2EContextTimeZone {
    return {
      name: Intl.DateTimeFormat().resolvedOptions().timeZone,
      offsetsInMinutes: ['2026-01-15T12:00:00Z', '2026-07-15T12:00:00Z'].map((date) =>
        new Date(date).getTimezoneOffset(),
      ),
    };
  }

  protected static async compile(appModule: Type<unknown>): Promise<TestingModule> {
    return await Test.createTestingModule({ imports: [appModule] }).compile();
  }

  protected assertInitialized<T>(value: Maybe<T>): asserts value is T {
    if (value === undefined) {
      throw new Error('The e2e context is read before init(): use it inside it() and hooks');
    }
  }

  protected routes(): IE2EContextRoute[] {
    const config = this.moduleFixture.get(ConfigService);
    const prefix = config.getOrThrow<string>('API_PREFIX');
    const reflector = this.app.get(Reflector);
    const container = this.app.get(ModulesContainer);
    const scanner = new MetadataScanner();
    const controllers = [...container.values()].flatMap((module) =>
      [...module.controllers.values()].map(({ metatype }) => metatype as Type<unknown>),
    );
    const routes = controllers.flatMap((controller) => {
      const prototype = controller.prototype as Record<string, IE2EContextHandler>;
      const controllerPath = reflector.get<string>(PATH_METADATA, controller);
      const names = scanner
        .getAllMethodNames(prototype)
        .filter(
          (name) => reflector.get<Maybe<string>>(PATH_METADATA, prototype[name]) !== undefined,
        );

      return names.map((name) => {
        const handler = prototype[name];
        const handlerPath = reflector.get<string>(PATH_METADATA, handler);
        const method = RequestMethod[reflector.get<RequestMethod>(METHOD_METADATA, handler)];
        const segments = [prefix, controllerPath, handlerPath]
          .join('/')
          .split('/')
          .filter((segment) => segment.length > 0);
        const path = `/${segments.join('/')}`;
        const targets: IE2EContextRoute['targets'] = [handler, controller];
        const dtos = E2EContext.dtosOf(controller, prototype, name);

        return { key: `${path} ${method}`, route: `${method} ${path}`, targets, dtos };
      });
    });

    return routes
      .sort((left, right) => (left.key < right.key ? -1 : 1))
      .map(({ route, targets, dtos }) => ({ route, targets, dtos }));
  }

  private static dtosOf(controller: Type<unknown>, prototype: object, name: string): string[] {
    const args = (Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) ?? {}) as Record<
      string,
      { index: number }
    >;
    const types = Reflect.getMetadata(PARAMTYPES_METADATA, prototype, name) as Type<unknown>[];
    const validated = [RouteParamtypes.PARAM, RouteParamtypes.QUERY, RouteParamtypes.BODY];

    return validated.flatMap((paramtype) =>
      Object.entries(args)
        .filter(([key]) => key.split(':')[0] === String(paramtype))
        .map(([, { index }]) => types[index].name),
    );
  }

  private static async connectRedis(moduleFixture: TestingModule): Promise<void> {
    const redis = moduleFixture.get<IE2ERedis>(CACHE_REDIS_CLIENT_TOKEN);

    if (redis.status !== 'ready') {
      await new Promise<void>((resolve) => {
        redis.once('ready', resolve);
      });
    }
  }

  private static jwtServiceOf(
    moduleFixture: TestingModule,
    audience: AuthAudienceEnum,
  ): JwtService {
    const config = moduleFixture.get(ConfigService);
    const secret = config.getOrThrow<string>('JWT_SECRET');
    const algorithm = AuthTokenAlgorithmEnum.HS256;

    return new JwtService({ secret, signOptions: { algorithm, audience } });
  }

  private static async start(
    moduleFixture: TestingModule,
    appName: AppNameEnum,
  ): Promise<INestApplication> {
    const httpAdapter = AppHttpAdapter.create(appName);
    const app = moduleFixture.createNestApplication(httpAdapter, { bufferLogs: true });

    app.use((request: IncomingMessage, response: never, next: () => void) => {
      E2EArrayBodyRecorder.record(request, response, next);
    });

    const bootstrap = AppBootstrap.create(app, appName);

    await bootstrap.execute();

    return app;
  }
}
