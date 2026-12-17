import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  TagCommonReplaceOutcomeEnum,
  type ITagCommonReplaceCommand,
  type ITagCommonReplaceView,
} from '@acme-staff/contracts/tag';

import { TagCommonReplaceModel } from '../../domain';
import {
  TAG_COMMON_REPLACE_REPOSITORY_PORT,
  TAG_COMMON_TRANSACTION_PORT,
  type ITagCommonReplaceRepositoryPort,
  type ITagCommonTransactionPort,
} from '../../outbound';

@Injectable()
export class TagCommonReplaceCase {
  constructor(
    @Inject(TAG_COMMON_REPLACE_REPOSITORY_PORT)
    private readonly repository: ITagCommonReplaceRepositoryPort,
    @Inject(TAG_COMMON_TRANSACTION_PORT)
    private readonly transaction: ITagCommonTransactionPort,
    @InjectPinoLogger(TagCommonReplaceCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: ITagCommonReplaceCommand): Promise<ITagCommonReplaceView> {
    const { subjectType, subjectId } = command;
    const replaceView = await this.transaction.run(() => this.replace(command));
    const { outcome, tags } = replaceView;

    if (outcome === TagCommonReplaceOutcomeEnum.TAG_NOT_FOUND) {
      return replaceView;
    }

    const replaceLoggerPayload = TagCommonReplaceModel.toLoggerPayload({
      subjectType,
      subjectId,
      tags,
    });

    if (outcome === TagCommonReplaceOutcomeEnum.UNCHANGED) {
      this.logger.info(replaceLoggerPayload, 'Subject tags replace was a no-op');

      return replaceView;
    }

    this.logger.info(replaceLoggerPayload, 'Subject tags replaced');

    return replaceView;
  }

  private async replace(command: ITagCommonReplaceCommand): Promise<ITagCommonReplaceView> {
    const { subjectType, subjectId, tagIds } = command;
    const tags = await this.repository.lockMany(tagIds);
    const missingTagIds = TagCommonReplaceModel.missingTagIds(tagIds, tags);

    if (missingTagIds.length > 0) {
      return { outcome: TagCommonReplaceOutcomeEnum.TAG_NOT_FOUND, tags: [], missingTagIds };
    }

    const subjectTagRecords = await this.repository.findTagSubjects({ subjectType, subjectId });
    const subjectTags = TagCommonReplaceModel.reconstitute({
      subjectType,
      subjectId,
      subjectTags: subjectTagRecords,
    });
    const subjectTagChanges = subjectTags.replace(tags);
    const tagSnapshots = TagCommonReplaceModel.toSnapshots(tags);

    if (!subjectTagChanges.isChanged) {
      return {
        outcome: TagCommonReplaceOutcomeEnum.UNCHANGED,
        tags: tagSnapshots,
        missingTagIds: [],
      };
    }

    await this.repository.deleteTagSubjects(subjectTagChanges.unlink);
    await this.repository.insertTagSubjects(subjectTagChanges.link);

    return { outcome: TagCommonReplaceOutcomeEnum.REPLACED, tags: tagSnapshots, missingTagIds: [] };
  }
}
