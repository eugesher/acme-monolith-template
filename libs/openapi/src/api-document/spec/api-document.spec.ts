import { Body, Controller, Get, HttpStatus, Module, Param, Post } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NodeAdapter } from '@nestjs/platform-node';
import {
  ApiConflictResponse,
  ApiExtension,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';
import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject, ResponseObject } from '@nestjs/swagger';

import {
  ApiErrorResponses,
  ApiIdempotencyKeyHeader,
  ApiIfMatchHeader,
  ApiOverloadResponse,
  ErrorResponseDto,
  ErrorResponseSchema,
} from '@acme-libs/http';
import { AppNameEnum, AuthOpenApiExtensionEnum } from '@acme-libs/kernel';

import { ApiDocument } from '../api-document';

class ItemResponseDto {
  public id: string;
}

class ItemProbeResponseDto {
  public status: string;
}

@Controller('items')
class ItemController {
  @Get('probe')
  @ApiSecurity({})
  @ApiOkResponse({ type: ItemProbeResponseDto })
  @ApiServiceUnavailableResponse({ type: ItemProbeResponseDto })
  public probe(): ItemProbeResponseDto {
    return { status: 'ok' };
  }

  @Get(':itemId')
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiOkResponse({ type: ItemResponseDto })
  public getOne(@Param('itemId') itemId: string): ItemResponseDto {
    return { id: itemId };
  }

  @Post(':itemId/archive')
  @ApiOperation({ summary: 'Archive an item', description: 'Hides the item from the catalog.' })
  @ApiExtension(AuthOpenApiExtensionEnum.PERMISSION, 'product:archive')
  @ApiIfMatchHeader()
  @ApiOkResponse({ type: ItemResponseDto })
  public archive(@Param('itemId') itemId: string): ItemResponseDto {
    return { id: itemId };
  }

  @Post(':itemId/rename')
  @ApiIdempotencyKeyHeader()
  @ApiErrorResponses({
    filterStatus: { ITEM_NAME_INVALID: HttpStatus.BAD_REQUEST },
    codes: ['ITEM_NAME_INVALID'],
  })
  @ApiOkResponse({ type: ItemResponseDto })
  public rename(@Param('itemId') itemId: string): ItemResponseDto {
    return { id: itemId };
  }

  @Post()
  @ApiExtension(AuthOpenApiExtensionEnum.PERMISSION, 'product:write')
  @ApiOkResponse({ type: ItemResponseDto })
  @ApiOverloadResponse()
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'IDEMPOTENCY_KEY_IN_FLIGHT' })
  public create(@Body() request: ItemResponseDto): ItemResponseDto {
    return request;
  }
}

@Module({ controllers: [ItemController] })
class ItemModule {}

describe('ApiDocument', () => {
  let app: INestApplication;

  const documentOf = async (appName: AppNameEnum): Promise<OpenAPIObject> => {
    app = await NestFactory.create(ItemModule, new NodeAdapter(), { logger: false });
    app.setGlobalPrefix('api');

    return ApiDocument.create(app, appName);
  };
  const statusesOf = (document: OpenAPIObject, path: string, method: 'get' | 'post'): string[] =>
    Object.keys(document.paths[path][method]?.responses ?? {}).sort();
  const headersOf = (
    document: OpenAPIObject,
    path: string,
    method: 'get' | 'post',
    status: string,
  ): string[] => {
    const response = document.paths[path][method]?.responses[status] as ResponseObject;

    return Object.keys(response.headers ?? {}).sort();
  };

  afterEach(async () => {
    await app.close();
  });

  it('titles the document of the app and signs its routes with a bearer token', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);

    expect(document.info.title).toBe('ACME staff API');
    expect(document.security).toEqual([{ bearer: [] }]);
  });

  it('adds 400 to a route with input, 401 unless public, 403 with a permission and 429 to all', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);

    expect([
      statusesOf(document, '/api/items/probe', 'get'),
      statusesOf(document, '/api/items/{itemId}', 'get'),
      statusesOf(document, '/api/items', 'post'),
    ]).toEqual([
      ['200', '429', '503', 'default'],
      ['200', '400', '401', '429', 'default'],
      ['200', '400', '401', '403', '409', '429', '503', 'default'],
    ]);
  });

  it('describes an added status by its code, as an enum of the error schema', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);

    expect(document.paths['/api/items/{itemId}'].get?.responses['400']).toEqual({
      description: 'VALIDATION_FAILED',
      content: {
        'application/json': {
          schema: {
            allOf: [
              { $ref: '#/components/schemas/ErrorResponseDto' },
              {
                type: 'object',
                properties: {
                  code: { type: 'string', enum: ['VALIDATION_FAILED'] },
                  details: {
                    allOf: [{ $ref: '#/components/schemas/ValidationFailedDetailsResponseDto' }],
                    nullable: false,
                    description: 'VALIDATION_FAILED: ValidationFailedDetailsResponseDto',
                  },
                },
              },
            ],
          },
        },
      },
      headers: expect.any(Object) as unknown,
    });
    expect(Object.keys(document.components?.schemas ?? {})).toEqual(
      expect.arrayContaining([
        'ErrorResponseDto',
        'ValidationFailedDetailsResponseDto',
        'ValidationFieldResponseDto',
      ]),
    );
  });

  it('names the permission of a route in its description', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);

    expect([
      document.paths['/api/items'].post?.description,
      document.paths['/api/items/{itemId}/archive'].post?.description,
      document.paths['/api/items/{itemId}'].get?.description,
    ]).toEqual([
      'Needs the permission product:write.',
      'Hides the item from the catalog. Needs the permission product:archive.',
      undefined,
    ]);
  });

  it('adds the codes of a refused header to the 400 of a route that takes it', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);
    const response = document.paths['/api/items/{itemId}/archive'].post?.responses[
      '400'
    ] as ResponseObject;
    const schema = JSON.stringify(response.content);

    expect(response.description).toBe('VALIDATION_FAILED, IF_MATCH_INVALID');
    expect(schema).toContain('"enum":["VALIDATION_FAILED","IF_MATCH_INVALID"]');
  });

  it('adds the codes of a refused header to the error schema a route declares itself', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);
    const response = document.paths['/api/items/{itemId}/rename'].post?.responses[
      '400'
    ] as ResponseObject;

    expect(response.description).toBe(
      'VALIDATION_FAILED, ITEM_NAME_INVALID, IDEMPOTENCY_KEY_REQUIRED, IDEMPOTENCY_KEY_INVALID',
    );
    expect(response.content?.['application/json']?.schema).toEqual(
      ErrorResponseSchema.of([
        'VALIDATION_FAILED',
        'ITEM_NAME_INVALID',
        'IDEMPOTENCY_KEY_REQUIRED',
        'IDEMPOTENCY_KEY_INVALID',
      ]),
    );
  });

  it('adds no codes for a header that is never refused', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);
    const response = document.paths['/api/items/{itemId}'].get?.responses['400'] as ResponseObject;

    expect(response.description).toBe('VALIDATION_FAILED');
  });

  it('adds the codes of a refused header to a 400 without content', () => {
    const document = ApiDocument.complete(
      {
        openapi: '3.0.0',
        info: { title: 'Items', version: '1' },
        paths: {
          '/api/items/{itemId}/archive': {
            post: {
              parameters: [{ in: 'header', name: 'If-Match', required: true }],
              responses: { '400': { description: 'VALIDATION_FAILED' } },
            },
          },
        },
      },
      false,
    );
    const response = document.paths['/api/items/{itemId}/archive'].post?.responses[
      '400'
    ] as ResponseObject;

    expect([response.description, response.content]).toEqual([
      'VALIDATION_FAILED, IF_MATCH_INVALID',
      undefined,
    ]);
  });

  it('adds no 401 in an app without sign-in', async () => {
    const document = await documentOf(AppNameEnum.PROCESSOR_APP);

    expect(document.security).toBeUndefined();
    expect(statusesOf(document, '/api/items/{itemId}', 'get')).toEqual([
      '200',
      '400',
      '429',
      'default',
    ]);
  });

  it('describes the correlation and rate limit headers on every answer and Retry-After on a retry', async () => {
    const document = await documentOf(AppNameEnum.CUSTOMER_APP);
    const common = [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'x-correlation-id',
    ];

    expect([
      headersOf(document, '/api/items/probe', 'get', '200'),
      headersOf(document, '/api/items/probe', 'get', '503'),
      headersOf(document, '/api/items', 'post', '503'),
      headersOf(document, '/api/items', 'post', '409'),
      headersOf(document, '/api/items', 'post', '429'),
    ]).toEqual([
      common,
      common,
      ['Retry-After', ...common],
      ['Retry-After', ...common],
      ['Retry-After', ...common],
    ]);
  });

  it('completes an operation without input, security or content and keeps a referenced answer', () => {
    const document = ApiDocument.complete(
      {
        openapi: '3.0.0',
        info: { title: 'Items', version: '1' },
        paths: {
          '/api/items': {
            get: {
              responses: {
                '200': { description: 'The items' },
                '404': { $ref: '#/components/responses/NotFound' },
              },
            },
          },
        },
      },
      true,
    );

    expect(document.paths['/api/items'].get?.responses).toEqual({
      '200': {
        description: 'The items',
        headers: expect.objectContaining({
          'x-correlation-id': expect.any(Object) as unknown,
        }) as unknown,
      },
      '401': expect.objectContaining({ description: 'UNAUTHORIZED' }) as unknown,
      '404': { $ref: '#/components/responses/NotFound' },
      '429': expect.objectContaining({ description: 'TOO_MANY_REQUESTS' }) as unknown,
    });
  });
});
