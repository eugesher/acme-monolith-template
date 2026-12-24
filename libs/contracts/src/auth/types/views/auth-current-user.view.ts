export interface IAuthCurrentUserView {
  id: string;
  email: string;
  permissionCodes?: readonly string[];
}
