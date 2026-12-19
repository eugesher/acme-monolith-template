import { RoleAggregate } from '../aggregates/role.aggregate';
import type { IRoleReconstitute, IRoleSnapshot } from '../types';

export class RoleGetManyModel extends RoleAggregate {
  public static toViewData(records: IRoleReconstitute[]): IRoleSnapshot[] {
    return records.map((record) => {
      const role = RoleGetManyModel.reconstitute(record);

      return role.toSnapshot();
    });
  }

  private static reconstitute(this: void, record: IRoleReconstitute): RoleGetManyModel {
    return new RoleGetManyModel(record);
  }
}
