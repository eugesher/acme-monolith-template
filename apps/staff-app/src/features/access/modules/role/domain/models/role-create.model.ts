import { RoleAggregate } from '../aggregates/role.aggregate';
import type { IRoleCreateLoggerPayload, IRoleReconstitute } from '../types';

export class RoleCreateModel extends RoleAggregate {
  public static reconstitute(this: void, record: IRoleReconstitute): RoleCreateModel {
    return new RoleCreateModel(record);
  }

  public toLoggerPayload(): IRoleCreateLoggerPayload {
    return { id: this.id };
  }
}
