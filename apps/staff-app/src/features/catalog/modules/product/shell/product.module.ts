import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { ProductCoreModule } from '@acme-core/modules/product';
import { PRODUCT_CORE_PORT } from '@acme-core/contracts/product';
import { TagCommonModule } from '@acme-staff/common/modules';

import {
  ProductArchiveCase,
  ProductCreateCase,
  ProductGetManyCase,
  ProductGetOneCase,
  ProductGetTagsCase,
  ProductPublishCase,
  ProductReplaceTagsCase,
  ProductUpdateCase,
} from '../application';
import { ProductReadRepository, ProductTagCommonAdapter } from '../infrastructure';
import { PRODUCT_READ_REPOSITORY_PORT, PRODUCT_TAG_PORT } from '../outbound';
import { ProductController } from '../presentation';

@Module({
  imports: [ProductCoreModule, TagCommonModule],
  controllers: [ProductController],
  providers: [
    ApplicationProviderHelper.create(ProductArchiveCase, [PRODUCT_CORE_PORT]),
    ApplicationProviderHelper.create(ProductCreateCase, [PRODUCT_CORE_PORT]),
    ApplicationProviderHelper.create(ProductGetManyCase, [
      PRODUCT_READ_REPOSITORY_PORT,
      PRODUCT_TAG_PORT,
    ]),
    ApplicationProviderHelper.create(ProductGetOneCase, [PRODUCT_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(ProductGetTagsCase, [
      PRODUCT_READ_REPOSITORY_PORT,
      PRODUCT_TAG_PORT,
    ]),
    ApplicationProviderHelper.create(ProductPublishCase, [PRODUCT_CORE_PORT]),
    ApplicationProviderHelper.create(ProductReplaceTagsCase, [
      PRODUCT_READ_REPOSITORY_PORT,
      PRODUCT_TAG_PORT,
      TRANSACTION_PORT,
    ]),
    ApplicationProviderHelper.create(ProductUpdateCase, [PRODUCT_CORE_PORT]),
    ProductReadRepository.PROVIDER,
    ProductTagCommonAdapter.PROVIDER,
  ],
})
export class ProductModule {}
