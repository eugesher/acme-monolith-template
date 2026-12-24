import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { TagCommonModule } from '@acme-staff/common/modules';

import {
  OrderGetManyCase,
  OrderGetOneCase,
  OrderGetTagsCase,
  OrderReplaceTagsCase,
} from '../application';
import { OrderReadRepository, OrderTagCommonAdapter } from '../infrastructure';
import { ORDER_READ_REPOSITORY_PORT, ORDER_TAG_PORT } from '../outbound';
import { OrderController } from '../presentation';

@Module({
  imports: [TagCommonModule],
  controllers: [OrderController],
  providers: [
    ApplicationProviderHelper.create(OrderGetManyCase, [
      ORDER_READ_REPOSITORY_PORT,
      ORDER_TAG_PORT,
    ]),
    ApplicationProviderHelper.create(OrderGetOneCase, [ORDER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(OrderGetTagsCase, [
      ORDER_READ_REPOSITORY_PORT,
      ORDER_TAG_PORT,
    ]),
    ApplicationProviderHelper.create(OrderReplaceTagsCase, [
      ORDER_READ_REPOSITORY_PORT,
      ORDER_TAG_PORT,
      TRANSACTION_PORT,
    ]),
    OrderReadRepository.PROVIDER,
    OrderTagCommonAdapter.PROVIDER,
  ],
})
export class OrderModule {}
