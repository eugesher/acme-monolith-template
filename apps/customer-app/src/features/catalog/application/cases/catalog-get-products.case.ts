import { Inject, Injectable } from '@nestjs/common';

import { PaginationHelper, type IPageWindow } from '@acme-libs/toolkit';

import { CatalogGetProductsModel } from '../../domain';
import {
  CATALOG_CACHE_PORT,
  CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN,
  CATALOG_GET_PRODUCTS_REPOSITORY_PORT,
  type ICatalogCachePort,
  type ICatalogGetProductsRepositoryPort,
} from '../../outbound';
import type { ICatalogGetProductsCommand, ICatalogGetProductsView } from '../types';

@Injectable()
export class CatalogGetProductsCase {
  constructor(
    @Inject(CATALOG_GET_PRODUCTS_REPOSITORY_PORT)
    private readonly repository: ICatalogGetProductsRepositoryPort,
    @Inject(CATALOG_CACHE_PORT)
    private readonly cache: ICatalogCachePort,
    @Inject(CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN)
    private readonly cacheTtlMs: number,
  ) {}

  public async execute(command: ICatalogGetProductsCommand): Promise<ICatalogGetProductsView> {
    const pageWindow = PaginationHelper.clampPageWindow({ query: command });
    const { page, limit } = pageWindow;

    return await this.cache.read({
      page,
      limit,
      ttlMs: this.cacheTtlMs,
      compute: () => this.listPage(pageWindow),
    });
  }

  private async listPage(pageWindow: IPageWindow): Promise<ICatalogGetProductsView> {
    const { page, limit, offset } = pageWindow;
    const [records, total] = await this.repository.list({ limit, offset });
    const data = CatalogGetProductsModel.toViewData(records);

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
