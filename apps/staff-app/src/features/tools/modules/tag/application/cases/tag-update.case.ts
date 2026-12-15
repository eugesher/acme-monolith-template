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
    const nameAsRead = tag.name;

    tag.update(name);

    if (tag.name === nameAsRead) {
      return tag.toSnapshot();
    }

    const updated = await this.transaction.run(() => this.save(tag));
    const tagLoggerPayload = updated.toLoggerPayload();

    this.logger.info(tagLoggerPayload, 'Tag updated');

    return updated.toSnapshot();
  }

  private async save(tag: TagUpdateModel): Promise<TagUpdateModel> {
    const { id: tagId } = tag;

    await this.update(tag);

    return await this.accessService.load({ tagId }, TagUpdateModel.reconstitute);
  }

  private async update(tag: TagUpdateModel): Promise<void> {
    const tagUpdatePayload = tag.toUpdatePayload();
    const updateOutcome = await this.repository.update(tagUpdatePayload);

    if (updateOutcome === TagUpdateOutcomeEnum.DUPLICATE) {
      throw new TagNameTakenException(tagUpdatePayload.name);
    }
  }
}
