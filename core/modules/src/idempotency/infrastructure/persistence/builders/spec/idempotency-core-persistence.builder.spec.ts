import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { IdempotencyKey } from '@acme-core/entities';

import { IdempotencyCorePersistenceBuilder } from '../idempotency-core-persistence.builder';

describe('IdempotencyCorePersistenceBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<IdempotencyKey>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [IdempotencyKey],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(IdempotencyKey).createQueryBuilder(IdempotencyKey.name);
  });

  describe('forKey', () => {
    it('selects every field of the key in the scope', () => {
      const builder = new IdempotencyCorePersistenceBuilder(baseBuilder).forKey({
        scope: 'customer:101',
        key: 'key-1',
      });

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `IdempotencyKey`.`id` AS `IdempotencyKey_id`, `IdempotencyKey`.`scope` AS `IdempotencyKey_scope`, `IdempotencyKey`.`idempotencyKey` AS `IdempotencyKey_idempotencyKey`, `IdempotencyKey`.`requestFingerprint` AS `IdempotencyKey_requestFingerprint`, `IdempotencyKey`.`status` AS `IdempotencyKey_status`, `IdempotencyKey`.`responseBody` AS `IdempotencyKey_responseBody` FROM `idempotency_key` `IdempotencyKey` WHERE `IdempotencyKey`.`scope` = ? AND `IdempotencyKey`.`idempotencyKey` = ?',
        ['customer:101', 'key-1'],
      ]);
    });
  });
});
