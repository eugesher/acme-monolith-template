import { PaginationHelper, type IPage, type Maybe } from '@acme-libs/toolkit';

import type { IProductReadRepositoryPort, IProductTagPort, IProductView } from '../../outbound';
import type { IProductGetManyCommand } from '../types';

export class ProductGetManyCase {
  constructor(
    private readonly readRepository: IProductReadRepositoryPort,
    private readonly tag: IProductTagPort,
  ) {}

  public async execute(command: IProductGetManyCommand): Promise<IPage<IProductView>> {
    const { tagId } = command;
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const productIds = await this.findProductIds(tagId);

    if (productIds?.length === 0) {
      return PaginationHelper.toPage({ data: [], page, limit, total: 0 });
    }

    const [data, total] = await this.readRepository.list({ limit, offset, productIds });

    return PaginationHelper.toPage({ data, page, limit, total });
  }

  private async findProductIds(tagId: Maybe<string>): Promise<Maybe<string[]>> {
    if (tagId === undefined) {
      return undefined;
    }

    return await this.tag.findProductIds({ tagId });
  }
}
