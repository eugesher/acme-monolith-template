import { DomainException } from '@acme-libs/domain';

import type { ProductCoreExceptionCodeEnum } from '../../codes/product-core-exception-code.enum';

export abstract class ProductCoreBaseException extends DomainException {
  public abstract override readonly code: ProductCoreExceptionCodeEnum;
}
