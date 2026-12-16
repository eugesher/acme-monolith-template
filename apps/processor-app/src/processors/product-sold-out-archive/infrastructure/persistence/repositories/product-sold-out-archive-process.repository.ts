import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT,
  type IProductSoldOutArchiveProcessProductRecord,
  type IProductSoldOutArchiveProcessRepositoryPort,
} from '../../../outbound';
import { ProductSoldOutArchivePersistenceHost } from '../host/product-sold-out-archive-persistence.host';

@Injectable()
export class ProductSoldOutArchiveProcessRepository
  extends ProductSoldOutArchivePersistenceHost
  implements IProductSoldOutArchiveProcessRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveProcessRepositoryPort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT,
    useClass: ProductSoldOutArchiveProcessRepository,
  };

  public async findActiveSoldOutMany(): Promise<IProductSoldOutArchiveProcessProductRecord[]> {
    return await this.createProductBuilder().forActiveSoldOutMany().getMany();
  }
}
