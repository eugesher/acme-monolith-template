import { DomainException } from '@acme-libs/domain';

import type { ProductStockCoreExceptionCodeEnum } from '../../codes/product-stock-core-exception-code.enum';

export abstract class ProductStockCoreBaseException extends DomainException {
  public abstract override readonly code: ProductStockCoreExceptionCodeEnum;
}
