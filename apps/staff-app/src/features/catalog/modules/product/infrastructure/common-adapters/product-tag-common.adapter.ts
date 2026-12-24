import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  TAG_COMMON_PORT,
  TagCommonSubjectTagNotFoundException,
  TagCommonSubjectTypeEnum,
  type ITagCommonPort,
} from '@acme-staff/contracts/tag';

import { ProductTagNotFoundException } from '../../domain';
import {
  PRODUCT_TAG_PORT,
  type IProductTagFindCommand,
  type IProductTagFindProductIdsCommand,
  type IProductTagPort,
  type IProductTagReplaceCommand,
  type IProductTagView,
} from '../../outbound';

@Injectable()
export class ProductTagCommonAdapter implements IProductTagPort {
  public static readonly PROVIDER: ClassProvider<IProductTagPort> = {
    provide: PRODUCT_TAG_PORT,
    useClass: ProductTagCommonAdapter,
  };

  constructor(
    @Inject(TAG_COMMON_PORT)
    private readonly tag: ITagCommonPort,
  ) {}

  public async find(command: IProductTagFindCommand): Promise<IProductTagView[]> {
    const { productId } = command;

    return await this.tag.find({
      subjectType: TagCommonSubjectTypeEnum.PRODUCT,
      subjectId: productId,
    });
  }

  public async replace(command: IProductTagReplaceCommand): Promise<IProductTagView[]> {
    const { productId, tagIds } = command;

    try {
      return await this.tag.replace({
        subjectType: TagCommonSubjectTypeEnum.PRODUCT,
        subjectId: productId,
        tagIds,
      });
    } catch (error) {
      if (error instanceof TagCommonSubjectTagNotFoundException) {
        throw new ProductTagNotFoundException(error.missingTagIds);
      }

      throw error;
    }
  }

  public async findProductIds(command: IProductTagFindProductIdsCommand): Promise<string[]> {
    const { tagId } = command;

    return await this.tag.findSubjectIds({
      subjectType: TagCommonSubjectTypeEnum.PRODUCT,
      tagId,
    });
  }
}
