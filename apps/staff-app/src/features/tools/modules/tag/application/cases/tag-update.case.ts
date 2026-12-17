import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { TagNameTakenException, TagUpdateModel } from '../../domain';
import {
  TAG_TRANSACTION_PORT,
  TAG_UPDATE_REPOSITORY_PORT,
  TagUpdateOutcomeEnum,
  type ITagTransactionPort,
  type ITagUpdateRepositoryPort,
} from '../../outbound';
import { TagAccessService } from '../services/tag-access.service';
import type { ITagUpdateCommand, ITagView } from '../types';

@Injectable()
export class TagUpdateCase {
  constructor(
    private readonly accessService: TagAccessService,
    @Inject(TAG_UPDATE_REPOSITORY_PORT)
    private readonly repository: ITagUpdateRepositoryPort,
    @Inject(TAG_TRANSACTION_PORT)
    private readonly transaction: ITagTransactionPort,
    @InjectPinoLogger(TagUpdateCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: ITagUpdateCommand): Promise<ITagView> {
    const { tagId, name } = command;
    const tag = await this.accessService.load({ tagId }, TagUpdateModel.reconstitute);
    const isUpdated = tag.update({ name });

    if (!isUpdated) {
      const tagLoggerPayload = tag.toLoggerPayload();

      this.logger.info(tagLoggerPayload, 'Tag update was a no-op');

      return tag.toSnapshot();
    }

    const updatedTag = await this.transaction.run(() => this.update(tag));
    const tagLoggerPayload = updatedTag.toLoggerPayload();

    this.logger.info(tagLoggerPayload, 'Tag updated');

    return updatedTag.toSnapshot();
  }

  private async update(tag: TagUpdateModel): Promise<TagUpdateModel> {
    const tagUpdatePayload = tag.toUpdatePayload();
    const updateOutcome = await this.repository.update(tagUpdatePayload);

    if (updateOutcome === TagUpdateOutcomeEnum.DUPLICATE) {
      throw new TagNameTakenException(tagUpdatePayload.name);
    }

    return await this.accessService.load({ tagId: tag.id }, TagUpdateModel.reconstitute);
  }
}
