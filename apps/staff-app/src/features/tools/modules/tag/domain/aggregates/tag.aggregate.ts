import { Entity } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

import { TagNameInvalidException } from '../errors';
import type {
  ITagCandidate,
  ITagCandidateInit,
  ITagReconstitute,
  ITagSnapshot,
  ITagUpdate,
} from '../types';

export class TagAggregate extends Entity {
  public static readonly NAME_MIN_LENGTH = 1;
  public static readonly NAME_MAX_LENGTH = 64;

  private name: string;
  private readonly createdAt: Date;
  private readonly updatedAt: Date;

  private constructor(record: ITagReconstitute) {
    const { id, name, createdAt, updatedAt } = record;

    super(id);

    this.name = TagAggregate.stored(`Tag ${id}`, 'name', TagAggregate.nameOf(name));
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  public static initCandidate(proposal: ITagCandidateInit): ITagCandidate {
    return { name: TagAggregate.validName(proposal.name) };
  }

  public static reconstitute(record: ITagReconstitute): TagAggregate {
    return new TagAggregate(record);
  }

  public update(changes: ITagUpdate): boolean {
    const name = changes.name === undefined ? this.name : TagAggregate.validName(changes.name);

    if (name === this.name) {
      return false;
    }

    this.name = name;

    return true;
  }

  public toSnapshot(): ITagSnapshot {
    return {
      id: this.id,
      name: this.name,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  private static nameOf(raw: string): Nullable<string> {
    const name = raw.trim();
    const { length } = Array.from(name);

    return length >= TagAggregate.NAME_MIN_LENGTH && length <= TagAggregate.NAME_MAX_LENGTH
      ? name
      : null;
  }

  private static validName(raw: string): string {
    const name = TagAggregate.nameOf(raw);

    if (name === null) {
      throw new TagNameInvalidException(TagAggregate.NAME_MAX_LENGTH);
    }

    return name;
  }
}
