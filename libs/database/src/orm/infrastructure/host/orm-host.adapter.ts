import { Injectable, type ClassProvider } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import type { EntityTarget, ObjectLiteral } from 'typeorm';

import { ORM_PORT, type IHostedRepository, type IOrmPort } from '@acme-libs/contracts/database';

import { HostedRepository } from '../../../repository/hosted.repository';

@Injectable()
export class OrmHostAdapter implements IOrmPort {
  public static readonly PROVIDER: ClassProvider<IOrmPort> = {
    provide: ORM_PORT,
    useClass: OrmHostAdapter,
  };

  constructor(private readonly transactionHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  public getRepository<Entity extends ObjectLiteral>(
    entity: EntityTarget<Entity>,
  ): IHostedRepository<Entity> {
    const repository = this.transactionHost.tx.getRepository(entity);

    return new HostedRepository(repository.target, repository.manager, repository.queryRunner);
  }
}
