import { Body, Controller, Get, Module, Param, Post } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  ApiConflictResponse,
  ApiExtension,
  ApiOkResponse,
  ApiSecurity,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';
import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject, ResponseObject } from '@nestjs/swagger';

import { ApiOverloadResponse, ErrorResponseDto } from '@acme-libs/http';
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
  @ApiOkResponse({ type: ItemResponseDto })
  public getOne(@Param('itemId') itemId: string): ItemResponseDto {
    return { id: itemId };
  }

  @Post()
  @ApiExtension(AuthOpenApiExtensionEnum.PERMISSION, 'product:write')
  @ApiOkResponse({ type: ItemResponseDto })
  @ApiOverloadResponse()
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'IDEMPOTENT_REQUEST_IN_FLIGHT' })
  public create(@Body() request: ItemResponseDto): ItemResponseDto {
    return request;
  }
}

@Module({ controllers: [ItemController] })
class ItemModule {}

describe('ApiDocument', () => {
  let app: INestApplication;

  const documentOf = async (appName: AppNameEnum): Promise<OpenAPIObject> => {
    app = await NestFactory.create(ItemModule, { logger: false });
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

  it('describes an added status by its code with the error schema', async () => {
    const document = await documentOf(AppNameEnum.STAFF_APP);

    expect(document.paths['/api/items/{itemId}'].get?.responses['400']).toEqual({
      description: 'VALIDATION_FAILED',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponseDto' } },
      },
      headers: expect.any(Object) as unknown,
    });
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
