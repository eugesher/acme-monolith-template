import { Entity } from '@acme-libs/domain';
import { TagCommonSubjectTagNotFoundException } from '@acme-staff/contracts/tag';

import type {
  ITagSubjectId,
  ITagSubjectPendingChanges,
  ITagSubjectReconstitute,
  ITagSubjectReplacement,
  ITagSubjectSnapshot,
} from '../types';

export class TagSubjectAggregate extends Entity<ITagSubjectId> {
  private tagIds: readonly string[];
  private readonly storedTagIds: readonly string[];

  public get pendingChanges(): ITagSubjectPendingChanges {
    return {
      addedTagIds: this.tagIds.filter((tagId) => !this.storedTagIds.includes(tagId)),
      removedTagIds: this.storedTagIds.filter((tagId) => !this.tagIds.includes(tagId)),
    };
  }

  private constructor(record: ITagSubjectReconstitute) {
    const { subjectType, subjectId, tagIds } = record;

    super({ subjectType, subjectId });

    this.storedTagIds = tagIds;
    this.tagIds = this.storedTagIds;
  }

  public static reconstitute(record: ITagSubjectReconstitute): TagSubjectAggregate {
    return new TagSubjectAggregate(record);
  }

  public replace(replacement: ITagSubjectReplacement): boolean {
    const tagIds = TagSubjectAggregate.validTagIds(replacement);
    const isSame =
      tagIds.length === this.tagIds.length && tagIds.every((tagId) => this.tagIds.includes(tagId));

    if (isSame) {
      return false;
    }

    this.tagIds = tagIds;

    return true;
  }

  public toSnapshot(): ITagSubjectSnapshot {
    return { ...this.id, tagIds: this.tagIds };
  }

  private static validTagIds(replacement: ITagSubjectReplacement): readonly string[] {
    const tagIds = [...new Set(replacement.tagIds)];
    const missingTagIds = tagIds.filter((tagId) => !replacement.knownTagIds.includes(tagId));

    if (missingTagIds.length > 0) {
      throw new TagCommonSubjectTagNotFoundException(missingTagIds);
    }

    return tagIds;
  }
}
