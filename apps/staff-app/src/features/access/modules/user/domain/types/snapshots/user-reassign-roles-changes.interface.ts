import type { IUserReassignRolesLinkPayload } from './user-reassign-roles-link-payload.interface';

export interface IUserReassignRolesChanges {
  readonly isChanged: boolean;
  readonly link: IUserReassignRolesLinkPayload;
  readonly unlink: IUserReassignRolesLinkPayload;
}
