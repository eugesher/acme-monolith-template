import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  TAG_COMMON_PORT,
  TagCommonSubjectTagNotFoundException,
  TagCommonSubjectTypeEnum,
  type ITagCommonPort,
} from '@acme-staff/contracts/tag';

import { OrderTagNotFoundException } from '../../domain';
import {
  ORDER_TAG_PORT,
  type IOrderTagFindCommand,
  type IOrderTagFindOrderIdsCommand,
  type IOrderTagPort,
  type IOrderTagReplaceCommand,
  type IOrderTagView,
} from '../../outbound';

@Injectable()
export class OrderTagCommonAdapter implements IOrderTagPort {
  public static readonly PROVIDER: ClassProvider<IOrderTagPort> = {
    provide: ORDER_TAG_PORT,
    useClass: OrderTagCommonAdapter,
  };

  constructor(
    @Inject(TAG_COMMON_PORT)
    private readonly tag: ITagCommonPort,
  ) {}

  public async find(command: IOrderTagFindCommand): Promise<IOrderTagView[]> {
    const { orderId } = command;

    return await this.tag.find({
      subjectType: TagCommonSubjectTypeEnum.ORDER,
      subjectId: orderId,
    });
  }

  public async replace(command: IOrderTagReplaceCommand): Promise<IOrderTagView[]> {
    const { orderId, tagIds } = command;

    try {
      return await this.tag.replace({
        subjectType: TagCommonSubjectTypeEnum.ORDER,
        subjectId: orderId,
        tagIds,
      });
    } catch (error) {
      if (error instanceof TagCommonSubjectTagNotFoundException) {
        throw new OrderTagNotFoundException(error.missingTagIds);
      }

      throw error;
    }
  }

  public async findOrderIds(command: IOrderTagFindOrderIdsCommand): Promise<string[]> {
    const { tagId } = command;

    return await this.tag.findSubjectIds({
      subjectType: TagCommonSubjectTypeEnum.ORDER,
      tagId,
    });
  }
}
