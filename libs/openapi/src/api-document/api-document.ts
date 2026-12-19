import { HttpStatus, type INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type HeadersObject,
  type OpenAPIObject,
  type OperationObject,
  type PathItemObject,
  type ResponseObject,
  type SchemaObject,
} from '@nestjs/swagger';

import {
  ErrorResponseDto,
  ErrorResponseSchema,
  IdempotencyKeyHelper,
  IfMatchHelper,
  StrictValidationPipe,
} from '@acme-libs/http';
import { AppNameEnum, AuthOpenApiExtensionEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

export class ApiDocument {
  private static readonly DOCUMENTS: Record<
    AppNameEnum,
    { title: string; description: string; bearer: boolean }
  > = {
    [AppNameEnum.STAFF_APP]: {
      title: 'ACME staff API',
      description:
        'The back-office surface: staff users, roles and permissions, the product catalog, sales orders, warehouse stock, the ledger, and the notes and tags of the staff.',
      bearer: true,
    },
    [AppNameEnum.CUSTOMER_APP]: {
      title: 'ACME customer API',
      description:
        'The customer-facing surface: sign-up and sign-in, the product catalog, and the orders of the signed-in customer.',
      bearer: true,
    },
    [AppNameEnum.PROCESSOR_APP]: {
      title: 'ACME processor app',
      description:
        'The background worker: it appends the ledger records the APIs enqueue, archives a published product an order leaves without stock, and purges expired and stuck idempotency keys every five minutes; it serves the health probes alone.',
      bearer: false,
    },
  };
  private static readonly ERROR_DESCRIPTION =
    'Any other error, such as INTERNAL_SERVER_ERROR: the name of the HTTP status';
  private static readonly ERROR_SCHEMA = {
    $ref: `#/components/schemas/${ErrorResponseDto.name}`,
  };
  private static readonly METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;
  private static readonly HEADERS: HeadersObject = {
    'x-correlation-id': {
      description: 'The id of the request in the logs and the traces',
      schema: { type: 'string', format: 'uuid' },
    },
    'X-RateLimit-Limit': {
      description: 'The number of requests the window allows',
      schema: { type: 'integer' },
    },
    'X-RateLimit-Remaining': {
      description: 'The number of requests left in the window',
      schema: { type: 'integer' },
    },
    'X-RateLimit-Reset': {
      description: 'The seconds until the window starts again',
      schema: { type: 'integer' },
    },
  };
  private static readonly HEADER_CODES: Readonly<Record<string, readonly string[]>> = {
    [IdempotencyKeyHelper.HEADER]: [
      IdempotencyKeyHelper.REQUIRED_CODE,
      IdempotencyKeyHelper.INVALID_CODE,
    ],
    [IfMatchHelper.HEADER]: [IfMatchHelper.INVALID_CODE],
  };
  private static readonly RETRY_HEADERS: HeadersObject = {
    'Retry-After': {
      description: 'The seconds to wait before the request is sent again',
      schema: { type: 'integer' },
    },
  };

  public static create(app: INestApplication, appName: AppNameEnum): OpenAPIObject {
    const { title, description, bearer } = ApiDocument.DOCUMENTS[appName];
    const builder = new DocumentBuilder()
      .setTitle(title)
      .setDescription(description)
      .addGlobalResponse({
        status: 'default',
        description: ApiDocument.ERROR_DESCRIPTION,
        type: ErrorResponseDto,
      });

    if (bearer) {
      builder.addBearerAuth().addSecurityRequirements('bearer');
    }

    const document = SwaggerModule.createDocument(app, builder.build(), {
      extraModels: [ErrorResponseDto, ...ErrorResponseSchema.detailsModels()],
    });

    return ApiDocument.complete(document, bearer);
  }

  public static complete(document: OpenAPIObject, bearer: boolean): OpenAPIObject {
    const operations = Object.values(document.paths).flatMap((pathItem: PathItemObject) =>
      ApiDocument.METHODS.flatMap((method) => pathItem[method] ?? []),
    );

    for (const operation of operations) {
      ApiDocument.declarePermission(operation);
      ApiDocument.declareStatuses(operation, bearer);
      ApiDocument.declareHeaderCodes(operation);
      ApiDocument.declareErrorCodes(operation);
      ApiDocument.declareHeaders(operation);
    }

    return document;
  }

  private static declareStatuses(operation: OperationObject, bearer: boolean): void {
    const isPublic = operation.security?.every((rule) => Object.keys(rule).length === 0) ?? false;
    const takesInput =
      (operation.parameters ?? []).length > 0 || operation.requestBody !== undefined;
    const needsPermission = Object.hasOwn(operation, AuthOpenApiExtensionEnum.PERMISSION);
    const statuses: [HttpStatus, string][] = [
      ...ApiDocument.statusIf(takesInput, HttpStatus.BAD_REQUEST, StrictValidationPipe.CODE),
      ...ApiDocument.statusIf(bearer && !isPublic, HttpStatus.UNAUTHORIZED),
      ...ApiDocument.statusIf(needsPermission, HttpStatus.FORBIDDEN),
      ...ApiDocument.statusIf(true, HttpStatus.TOO_MANY_REQUESTS),
    ];

    for (const [status, code] of statuses) {
      operation.responses[status] ??= {
        description: code,
        content: { 'application/json': { schema: ApiDocument.ERROR_SCHEMA } },
      };
    }
  }

  private static declarePermission(operation: OperationObject): void {
    const permission: unknown = Reflect.get(operation, AuthOpenApiExtensionEnum.PERMISSION);

    if (typeof permission !== 'string') {
      return;
    }

    const needs = `Needs the permission ${permission}.`;

    operation.description = operation.description ? `${operation.description} ${needs}` : needs;
  }

  private static declareHeaderCodes(operation: OperationObject): void {
    const headerCodes = (operation.parameters ?? []).flatMap((parameter) =>
      'in' in parameter && parameter.in === 'header'
        ? (ApiDocument.HEADER_CODES[parameter.name] ?? [])
        : [],
    );
    const response = operation.responses[HttpStatus.BAD_REQUEST] as Maybe<ResponseObject>;

    if (headerCodes.length === 0 || response === undefined) {
      return;
    }

    response.description = [response.description, ...headerCodes].join(', ');

    const schema = response.content?.['application/json']?.schema;

    if (schema !== undefined && 'allOf' in schema) {
      ErrorResponseSchema.addCodes(schema, headerCodes);
    }
  }

  private static declareErrorCodes(operation: OperationObject): void {
    for (const [status, response] of Object.entries(operation.responses)) {
      const media = (response as Maybe<ResponseObject>)?.content?.['application/json'];
      const schema = media?.schema as Maybe<SchemaObject & { $ref?: string }>;
      const description = (response as ResponseObject).description;

      if (
        status === 'default' ||
        media === undefined ||
        schema?.$ref !== ApiDocument.ERROR_SCHEMA.$ref ||
        !ErrorResponseSchema.CODE_LIST.test(description)
      ) {
        continue;
      }

      media.schema = ErrorResponseSchema.of(description.split(', '));
    }
  }

  private static statusIf(
    condition: boolean,
    status: HttpStatus,
    code: string = HttpStatus[status],
  ): [HttpStatus, string][] {
    return condition ? [[status, code]] : [];
  }

  private static declareHeaders(operation: OperationObject): void {
    for (const [status, response] of Object.entries(operation.responses)) {
      if (response === undefined || '$ref' in response) {
        continue;
      }

      const retry = ApiDocument.asksToRetry(status, response) ? ApiDocument.RETRY_HEADERS : {};

      response.headers = { ...ApiDocument.HEADERS, ...retry, ...response.headers };
    }
  }

  private static asksToRetry(status: string, response: ResponseObject): boolean {
    const isError = JSON.stringify(response.content ?? {}).includes(ErrorResponseDto.name);

    return (
      status === String(HttpStatus.TOO_MANY_REQUESTS) ||
      (status === String(HttpStatus.SERVICE_UNAVAILABLE) && isError) ||
      (status === String(HttpStatus.CONFLICT) &&
        response.description.includes(IdempotencyKeyHelper.IN_FLIGHT_CODE))
    );
  }
}
