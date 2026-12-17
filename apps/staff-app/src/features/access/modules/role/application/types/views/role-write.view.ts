import type { RoleReassignPermissionsModel } from '../../../domain';

export interface IRoleWriteView {
  role: RoleReassignPermissionsModel;
  isChanged: boolean;
}
