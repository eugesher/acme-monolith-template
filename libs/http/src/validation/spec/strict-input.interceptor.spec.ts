import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { of } from 'rxjs';
import type { CallHandler, ExecutionContext } from '@nestjs/common';

import { StrictInputInterceptor } from '../strict-input.interceptor';

@Controller('items')
class ItemController {
  @Get()
  public getMany(@Query() query: object): object {
    return query;
  }

  @Get(':itemId')
  public getOne(): object {
    return {};
  }

  @Post()
  public create(@Body() request: object): object {
    return request;
  }

  @Post(':itemId/archive')
  public archive(): object {
    return {};
  }
}

describe('StrictInputInterceptor', () => {
  const interceptor = new StrictInputInterceptor();
  const next: CallHandler = { handle: () => of('answered') };
  const contextOf = (
    handler: keyof ItemController,
    request: { method: string; query?: unknown; body?: unknown },
  ): ExecutionContext =>
    ({
      getClass: () => ItemController,
      getHandler: () => ({ name: handler }),
      switchToHttp: () => ({ getRequest: () => ({ query: {}, ...request }) }),
    }) as unknown as ExecutionContext;

  it.each([
    ['a query to a route that takes one', 'getMany', { method: 'GET', query: { page: '2' } }],
    ['no query to a route that takes none', 'getOne', { method: 'GET' }],
    ['a body to a route that takes one', 'create', { method: 'POST', body: { name: 'Lamp' } }],
    ['no body to an action', 'archive', { method: 'POST' }],
    ['an empty body to an action', 'archive', { method: 'POST', body: {} }],
    [
      'a body to a route that takes none and is not a write',
      'getOne',
      { method: 'GET', body: { x: 1 } },
    ],
  ] as const)('lets through %s', (_case, handler, request) => {
    const answered = interceptor.intercept(contextOf(handler, request), next);

    expect(answered).toBeDefined();
  });

  it.each([
    [
      'a query to a route that takes none',
      'getOne',
      { method: 'GET', query: { expand: 'tags' } },
      [{ field: 'expand', messages: ['property expand should not exist'] }],
    ],
    [
      'a body to an action',
      'archive',
      { method: 'POST', body: { reason: 'old' } },
      [{ field: 'reason', messages: ['property reason should not exist'] }],
    ],
    [
      'both',
      'archive',
      { method: 'POST', query: { force: 'true' }, body: { reason: 'old' } },
      [
        { field: 'force', messages: ['property force should not exist'] },
        { field: 'reason', messages: ['property reason should not exist'] },
      ],
    ],
  ] as const)('refuses %s with VALIDATION_FAILED', (_case, handler, request, fields) => {
    const refusal = ((): unknown => {
      try {
        return interceptor.intercept(contextOf(handler, request), next);
      } catch (error) {
        return error;
      }
    })();

    expect(refusal).toBeInstanceOf(BadRequestException);
    expect((refusal as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      message: 'The request is not valid',
      details: { fields },
    });
  });
});
