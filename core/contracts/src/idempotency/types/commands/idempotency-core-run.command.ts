import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IIdempotencyCoreRunCommand {
  actorType: ActorTypeEnum.CUSTOMER | ActorTypeEnum.STAFF_USER;
  actorId: string;
  key: string;
  body: object;
}
