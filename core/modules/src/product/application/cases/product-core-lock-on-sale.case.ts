import { Inject, Injectable } from '@nestjs/common';

import type { IProductCoreLockOnSaleCommand } from '@acme-core/contracts/product';

import { ProductCoreLockOnSaleModel } from '../../domain';
import {
  PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT,
  type IProductCoreLockOnSaleRepositoryPort,
} from '../../outbound';

@Injectable()
export class ProductCoreLockOnSaleCase {
  constructor(
    @Inject(PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT)
    private readonly repository: IProductCoreLockOnSaleRepositoryPort,
  ) {}

  public async execute(command: IProductCoreLockOnSaleCommand): Promise<string[]> {
    const { productIds } = command;
    const productRecords = await this.repository.lockMany([...new Set(productIds)]);

    return ProductCoreLockOnSaleModel.toOnSaleIds(productRecords);
  }
}
