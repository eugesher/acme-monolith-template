export interface IAuthIdentitySubjectView {
  id: string;
  email: string;
  roles: readonly { id: string; name: string }[];
}
