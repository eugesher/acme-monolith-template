import { Inject, Injectable } from '@nestjs/common';

import { ProductNotFoundException, ProductTagNotFoundException } from '../../domain';
import {
  PRODUCT_REPLACE_TAGS_REPOSITORY_PORT,
  PRODUCT_TAG_PORT,
  PRODUCT_TRANSACTION_PORT,
  ProductTagReplaceOutcomeEnum,
  type IProductReplaceTagsRepositoryPort,
  type IProductTagPort,
  type IProductTransactionPort,
} from '../../outbound';
import type { IProductReplaceTagsCommand, IProductTagsView } from '../types';

@Injectable()
export class ProductReplaceTagsCase {
  constructor(
    @Inject(PRODUCT_REPLACE_TAGS_REPOSITORY_PORT)
    private readonly repository: IProductReplaceTagsRepositoryPort,
    @Inject(PRODUCT_TAG_PORT)
    private readonly tag: IProductTagPort,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
  ) {}

  public async execute(command: IProductReplaceTagsCommand): Promise<IProductTagsView> {
    return await this.transaction.run(() => this.replaceTags(command));
  }

  private async replaceTags(command: IProductReplaceTagsCommand): Promise<IProductTagsView> {
    const { productId, tagIds } = command;
    const product = await this.repository.lockOne(productId);

    if (!product) {
      throw new ProductNotFoundException(productId);
    }

    const replaceResult = await this.tag.replace({ productId, tagIds });
    const { outcome, tags, missingTagIds } = replaceResult;

    if (outcome === ProductTagReplaceOutcomeEnum.TAG_NOT_FOUND) {
      throw new ProductTagNotFoundException(missingTagIds);
    }

    return { data: tags };
  }
}
