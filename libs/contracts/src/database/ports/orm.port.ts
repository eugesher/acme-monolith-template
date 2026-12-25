import type { EntityTarget, ObjectLiteral, QueryDeepPartialEntity, Repository } from 'typeorm';

import type { PortToken } from '@acme-libs/toolkit';

import type { IHostedInsertedRowView } from '../types';

export interface IHostedRepository<Entity extends ObjectLiteral> extends Pick<
  Repository<Entity>,
  'createQueryBuilder' | 'delete' | 'existsBy' | 'insert' | 'softDelete' | 'update'
> {
  insertOne(entity: QueryDeepPartialEntity<Entity>): Promise<string>;
  insertReturning(entities: QueryDeepPartialEntity<Entity>[]): Promise<IHostedInsertedRowView[]>;
}

export interface IOrmPort {
  getRepository<Entity extends ObjectLiteral>(
    entity: EntityTarget<Entity>,
  ): IHostedRepository<Entity>;
}

export const ORM_PORT: PortToken<IOrmPort> = Symbol('ORM_PORT');
