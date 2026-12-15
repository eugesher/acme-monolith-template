import type { Nullable } from '@acme-libs/toolkit';

import type { IAuthCommonFindSubjectCommand, IAuthCommonSubjectView } from '../types';

export interface IAuthCommonPort {
  findSubject(command: IAuthCommonFindSubjectCommand): Promise<Nullable<IAuthCommonSubjectView>>;
  lockAccess(): Promise<void>;
  existsAccessManager(): Promise<boolean>;
}

export const AUTH_COMMON_PORT = Symbol('AUTH_COMMON_PORT');
