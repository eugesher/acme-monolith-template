import type { IUserRoleAssignment } from './user-role-assignment.interface';

export interface IUserCandidateInit extends IUserRoleAssignment {
  email: string;
  passwordHash: string;
}
