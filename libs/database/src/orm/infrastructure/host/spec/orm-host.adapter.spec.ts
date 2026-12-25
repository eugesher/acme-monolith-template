import {
  Repository,
  type EntityManager,
  type EntityTarget,
  type ObjectLiteral,
  type QueryRunner,
} from 'typeorm';
import type { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';

import { HostedRepository } from '../../../../repository/hosted.repository';
import { OrmHostAdapter } from '../orm-host.adapter';

describe('OrmHostAdapter', () => {
  class Item {}

  const queryRunner = { name: 'runner' } as unknown as QueryRunner;

  let tx: EntityManager;
  let adapter: OrmHostAdapter;

  const makeManager = (): EntityManager => {
    const manager = {
      getRepository: (entity: EntityTarget<ObjectLiteral>) =>
        new Repository(entity, manager, queryRunner),
    } as unknown as EntityManager;

    return manager;
  };

  beforeEach(() => {
    tx = makeManager();
    adapter = new OrmHostAdapter({
      get tx(): EntityManager {
        return tx;
      },
    } as unknown as TransactionHost<TransactionalAdapterTypeOrm>);
  });

  describe('getRepository', () => {
    it('answers a hosted repository of the entity on the current transaction', () => {
      const repository = adapter.getRepository(Item);

      expect(repository).toBeInstanceOf(HostedRepository);
      expect(repository).toMatchObject({ target: Item, manager: tx, queryRunner });
    });

    it('reads the current transaction on every call', () => {
      const first = tx;
      const second = makeManager();

      const before = adapter.getRepository(Item);
      tx = second;
      const after = adapter.getRepository(Item);

      expect((before as HostedRepository<Item>).manager).toBe(first);
      expect((after as HostedRepository<Item>).manager).toBe(second);
    });
  });
});
