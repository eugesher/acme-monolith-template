import { Catch, HttpStatus, type Type } from '@nestjs/common';

import { DomainHttpExceptionFilter, VersionDetailsResponseDto } from '@acme-libs/http';
import {
  ProductCoreBaseException,
  ProductCoreExceptionCodeEnum,
} from '@acme-core/contracts/product';

import { ProductBaseException, ProductExceptionCodeEnum } from '../../domain';
import { ProductTagNotFoundDetailsResponseDto } from '../dto';

type ProductHttpException = ProductBaseException | ProductCoreBaseException;

@Catch(ProductBaseException, ProductCoreBaseException)
export class ProductHttpExceptionFilter extends DomainHttpExceptionFilter<ProductHttpException> {
  public static readonly STATUS: Record<ProductHttpException['code'], HttpStatus> = {
    [ProductCoreExceptionCodeEnum.PRODUCT_SKU_INVALID]: HttpStatus.BAD_REQUEST,
    [ProductCoreExceptionCodeEnum.PRODUCT_NAME_INVALID]: HttpStatus.BAD_REQUEST,
    [ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_SKU_TAKEN]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT]: HttpStatus.CONFLICT,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH]: HttpStatus.PRECONDITION_FAILED,
    [ProductExceptionCodeEnum.PRODUCT_TAG_NOT_FOUND]: HttpStatus.UNPROCESSABLE_ENTITY,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_INVALID]: HttpStatus.INTERNAL_SERVER_ERROR,
  };
  public static readonly DETAILS: Partial<Record<ProductHttpException['code'], Type<unknown>>> = {
    [ProductExceptionCodeEnum.PRODUCT_TAG_NOT_FOUND]: ProductTagNotFoundDetailsResponseDto,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT]: VersionDetailsResponseDto,
    [ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH]: VersionDetailsResponseDto,
  };

  protected readonly status = ProductHttpExceptionFilter.STATUS;
}
