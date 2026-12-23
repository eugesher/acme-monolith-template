import { Entity } from '@acme-libs/domain';
import { ProductStatusEnum } from '@acme-core/domain/product';

import type { IProductCoreLockOnSaleReconstitute } from '../types';

export class ProductCoreLockOnSaleModel extends Entity {
  public get isOnSale(): boolean {
    return this.status === ProductStatusEnum.ACTIVE;
  }

  private constructor(
    id: string,
    private readonly status: ProductStatusEnum,
  ) {
    super(id);
  }

  public static reconstitute(
    record: IProductCoreLockOnSaleReconstitute,
  ): ProductCoreLockOnSaleModel {
    const { id, status } = record;

    return new ProductCoreLockOnSaleModel(id, status);
  }

  public static toOnSaleIds(records: IProductCoreLockOnSaleReconstitute[]): string[] {
    return records
      .map((record) => ProductCoreLockOnSaleModel.reconstitute(record))
      .filter((product) => product.isOnSale)
      .map((product) => product.id);
  }
}
