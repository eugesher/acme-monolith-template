import { SelectQueryBuilder } from 'typeorm';

import type { Tag } from '@acme-staff/common/entities';

import type { ITagListQuery } from '../../../outbound';

export class TagPersistenceBuilder extends SelectQueryBuilder<Tag> {
  public forOne(tagId: string): this {
    this.selectTag().where(`${this.alias}.id = :tagId`, { tagId });

    return this;
  }

  public forLockOne(tagId: string): this {
    this.forOne(tagId).setLock('pessimistic_write');

    return this;
  }

  public forList(query: ITagListQuery): this {
    const { limit, offset } = query;

    this.selectTag()
      .orderBy(`${this.alias}.name`, 'ASC')
      .addOrderBy(`${this.alias}.id`, 'ASC')
      .skip(offset)
      .take(limit);

    return this;
  }

  private selectTag(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.name`,
      `${this.alias}.createdAt`,
      `${this.alias}.updatedAt`,
    ]);

    return this;
  }
}
