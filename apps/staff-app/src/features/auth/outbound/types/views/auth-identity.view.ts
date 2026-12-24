export interface IAuthIdentityView {
  id: string;
  email: string;
  roles: readonly { id: string; name: string }[];
}
