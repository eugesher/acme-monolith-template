import { HttpException, type ArgumentsHost } from '@nestjs/common';
import { FILTER_CATCH_EXCEPTIONS } from '@nestjs/common/constants';

import { HttpExceptionFilter } from '@acme-libs/http';
import { makePinoLoggerMock } from '@acme-libs/testing';
import {
  IdempotencyCoreBaseException,
  IdempotencyCoreKeyInFlightException,
  IdempotencyCoreKeyReusedException,
} from '@acme-core/contracts/idempotency';
import {
  ProductStockCoreBaseException,
  ProductStockCoreInsufficientException,
  ProductStockCoreProductNotFoundException,
  ProductStockCoreQuantityInvalidException,
} from '@acme-core/contracts/product-stock';

import { ProductStockHttpExceptionFilter } from '../product-stock-http-exception.filter';

describe('ProductStockHttpExceptionFilter', () => {
  let baseCatch: jest.SpyInstance<void, [HttpException, ArgumentsHost]>;
  let filter: ProductStockHttpExceptionFilter;

  beforeEach(() => {
    baseCatch = jest
      .spyOn(HttpExceptionFilter.prototype, 'catch')
      .mockImplementation(() => undefined) as unknown as jest.SpyInstance<
      void,
      [HttpException, ArgumentsHost]
    >;
    filter = new ProductStockHttpExceptionFilter(
      {} as ConstructorParameters<typeof ProductStockHttpExceptionFilter>[0],
      makePinoLoggerMock(),
    );
  });

  it('catches the refusals of the key and of the stock', () => {
    const exceptions: unknown = Reflect.getMetadata(
      FILTER_CATCH_EXCEPTIONS,
      ProductStockHttpExceptionFilter,
    );

    expect(exceptions).toEqual([IdempotencyCoreBaseException, ProductStockCoreBaseException]);
  });

  it('hands the HttpException over together with the same host', () => {
    const host = {} as ArgumentsHost;

    filter.catch(new IdempotencyCoreKeyInFlightException(), host);

    expect(baseCatch).toHaveBeenCalledTimes(1);
    expect(baseCatch).toHaveBeenCalledWith(expect.any(HttpException), host);
  });

  it.each([
    [
      'PRODUCT_STOCK_QUANTITY_INVALID',
      400,
      new ProductStockCoreQuantityInvalidException(1000, 0, 'domain message'),
    ],
    [
      'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
      404,
      new ProductStockCoreProductNotFoundException('100', 'domain message'),
    ],
    ['IDEMPOTENCY_KEY_IN_FLIGHT', 409, new IdempotencyCoreKeyInFlightException('domain message')],
    [
      'PRODUCT_STOCK_INSUFFICIENT',
      409,
      new ProductStockCoreInsufficientException('100', 9, 8, 'domain message'),
    ],
    ['IDEMPOTENCY_KEY_REUSED', 422, new IdempotencyCoreKeyReusedException('domain message')],
  ])(
    'maps %s to %i with the code and the domain message in the body',
    (code, status, exception) => {
      filter.catch(exception, {} as ArgumentsHost);

      const [error] = baseCatch.mock.calls[0];

      expect(error.getStatus()).toBe(status);
      expect(error.getResponse()).toMatchObject({
        statusCode: status,
        message: 'domain message',
        code,
      });
    },
  );
});
