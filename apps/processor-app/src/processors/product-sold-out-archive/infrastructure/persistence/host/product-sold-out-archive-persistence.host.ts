import { Inject } from '@nestjs/common';

import { ORM_PORT, type IHostedRepository, type IOrmPort } from '@acme-libs/contracts/database';
import { Product } from '@acme-core/entities';

import { ProductSoldOutArchivePersistenceProductBuilder } from '../builders/product-sold-out-archive-persistence-product.builder';

export abstract class ProductSoldOutArchivePersistenceHost {
  protected get productRepository(): IHostedRepository<Product> {
    return this.orm.getRepository(Product);
  }

  constructor(
    @Inject(ORM_PORT)
    protected readonly orm: IOrmPort,
  ) {}

  protected createProductBuilder(): ProductSoldOutArchivePersistenceProductBuilder {
    return new ProductSoldOutArchivePersistenceProductBuilder(
      this.productRepository.createQueryBuilder(Product.name),
    );
  }
}
