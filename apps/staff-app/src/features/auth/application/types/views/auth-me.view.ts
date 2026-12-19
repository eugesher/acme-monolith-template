export interface IAuthMeView {
  id: string;
  email: string;
  roles: readonly { id: string; name: string }[];
}
