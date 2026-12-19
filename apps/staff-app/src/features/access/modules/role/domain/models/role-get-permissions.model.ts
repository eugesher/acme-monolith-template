import { RoleAggregate } from '../aggregates/role.aggregate';
import type { IRoleReconstitute } from '../types';

export class RoleGetPermissionsModel extends RoleAggregate {
  public static reconstitute(this: void, record: IRoleReconstitute): RoleGetPermissionsModel {
    return new RoleGetPermissionsModel(record);
  }
}
