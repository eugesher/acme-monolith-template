import { Entity } from '@acme-libs/domain';

import { TagNameInvalidException } from '../errors';
import type { ITagReconstitute, ITagSnapshot } from '../types';

export abstract class TagAggregate extends Entity {
  protected name: string;
  protected readonly createdAt: Date;
  protected readonly updatedAt: Date;

  private static readonly NAME_MAX_LENGTH = 64;

  protected constructor(record: ITagReconstitute) {
    const { id, name, createdAt, updatedAt } = record;

    super(id);
    this.name = TagAggregate.validName(name);
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  public toSnapshot(): ITagSnapshot {
    return {
      id: this.id,
      name: this.name,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  protected static validName(name: string): string {
    const trimmedName = name.trim();

    if (trimmedName.length === 0 || trimmedName.length > TagAggregate.NAME_MAX_LENGTH) {
      throw new TagNameInvalidException(TagAggregate.NAME_MAX_LENGTH);
    }

    return trimmedName;
  }
}
