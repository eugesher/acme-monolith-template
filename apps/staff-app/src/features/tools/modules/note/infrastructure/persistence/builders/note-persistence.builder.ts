import { SelectQueryBuilder } from 'typeorm';

import type { Note } from '@acme-staff/common/entities';

import type { INoteListQuery, INoteOwnedQuery } from '../../../outbound';

export class NotePersistenceBuilder extends SelectQueryBuilder<Note> {
  public forOwned(query: INoteOwnedQuery): this {
    const { noteId, authorId } = query;

    this.selectNote()
      .selectBody()
      .whereId(noteId)
      .andWhere(`${this.alias}.authorId = :authorId`, { authorId });

    return this;
  }

  public forLockOwned(query: INoteOwnedQuery): this {
    this.forOwned(query).setLock('pessimistic_write');

    return this;
  }

  public forOne(noteId: string): this {
    this.selectNote().selectBody().whereId(noteId);

    return this;
  }

  public forList(query: INoteListQuery): this {
    const { limit, offset, subjectType, subjectId, resolved, authorId } = query;

    this.selectNote().where(`${this.alias}.authorId = :authorId`, { authorId });

    if (subjectType !== undefined) {
      this.andWhere(`${this.alias}.subjectType = :subjectType`, { subjectType });
    }

    if (subjectId !== undefined) {
      this.andWhere(`${this.alias}.subjectId = :subjectId`, { subjectId });
    }

    if (resolved !== undefined) {
      this.andWhere(`${this.alias}.resolved = :resolved`, { resolved });
    }

    this.orderBy(`${this.alias}.id`, 'DESC').skip(offset).take(limit);

    return this;
  }

  private selectNote(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.subjectType`,
      `${this.alias}.subjectId`,
      `${this.alias}.title`,
      `${this.alias}.authorId`,
      `${this.alias}.resolved`,
      `${this.alias}.version`,
      `${this.alias}.createdAt`,
      `${this.alias}.updatedAt`,
    ]);

    return this;
  }

  private selectBody(): this {
    this.addSelect(`${this.alias}.body`);

    return this;
  }

  private whereId(noteId: string): this {
    this.andWhere(`${this.alias}.id = :noteId`, { noteId });

    return this;
  }
}
