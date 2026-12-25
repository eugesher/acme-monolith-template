import { PaginationHelper, type IPage, type IPageWindow } from '@acme-libs/toolkit';

import type {
  ICatalogCachePort,
  ICatalogProductView,
  ICatalogReadRepositoryPort,
} from '../../outbound';
import type { ICatalogGetProductsCommand } from '../types';

export class CatalogGetProductsCase {
  constructor(
    private readonly readRepository: ICatalogReadRepositoryPort,
    private readonly cache: ICatalogCachePort,
  ) {}

  public async execute(command: ICatalogGetProductsCommand): Promise<IPage<ICatalogProductView>> {
    const pageWindow = PaginationHelper.clampPageWindow({ query: command });
    const { page, limit } = pageWindow;

    return await this.cache.read({ page, limit, compute: () => this.listPage(pageWindow) });
  }

  private async listPage(pageWindow: IPageWindow): Promise<IPage<ICatalogProductView>> {
    const { page, limit, offset } = pageWindow;
    const [data, total] = await this.readRepository.list({ limit, offset });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
