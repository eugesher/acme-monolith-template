import { HttpStatus, type INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type HeadersObject,
  type OpenAPIObject,
  type OperationObject,
  type PathItemObject,
  type ResponseObject,
} from '@nestjs/swagger';

import { ErrorResponseDto, IdempotencyKeyHelper, StrictValidationPipe } from '@acme-libs/http';
import { AppNameEnum, AuthOpenApiExtensionEnum } from '@acme-libs/kernel';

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

    const document = SwaggerModule.createDocument(app, builder.build());

    return ApiDocument.complete(document, bearer);
  }

  public static complete(document: OpenAPIObject, bearer: boolean): OpenAPIObject {
    const operations = Object.values(document.paths).flatMap((pathItem: PathItemObject) =>
      ApiDocument.METHODS.flatMap((method) => pathItem[method] ?? []),
    );

    for (const operation of operations) {
      ApiDocument.declareStatuses(operation, bearer);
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
