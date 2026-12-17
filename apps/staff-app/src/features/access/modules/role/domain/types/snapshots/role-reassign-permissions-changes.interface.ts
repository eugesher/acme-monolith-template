import type { IRoleReassignPermissionsLinkPayload } from './role-reassign-permissions-link-payload.interface';

export interface IRoleReassignPermissionsChanges {
  readonly isChanged: boolean;
  readonly link: IRoleReassignPermissionsLinkPayload;
  readonly unlink: IRoleReassignPermissionsLinkPayload;
}
