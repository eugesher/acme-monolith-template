import { RoleAggregate } from '../aggregates/role.aggregate';
import type { IRoleReconstitute } from '../types';

export class RoleGetOneModel extends RoleAggregate {
  public static reconstitute(this: void, record: IRoleReconstitute): RoleGetOneModel {
    return new RoleGetOneModel(record);
  }
}
