export interface IUserRoleView {
  id: string;
  name: string;
}

export interface IUserRolesView {
  data: readonly IUserRoleView[];
}
