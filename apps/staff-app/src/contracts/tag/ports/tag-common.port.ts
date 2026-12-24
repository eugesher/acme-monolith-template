import type { PortToken } from '@acme-libs/toolkit';

import type {
  ITagCommonFindCommand,
  ITagCommonFindSubjectIdsCommand,
  ITagCommonReplaceCommand,
  ITagCommonTagView,
} from '../types';

export interface ITagCommonPort {
  find(command: ITagCommonFindCommand): Promise<ITagCommonTagView[]>;
  replace(command: ITagCommonReplaceCommand): Promise<ITagCommonTagView[]>;
  findSubjectIds(command: ITagCommonFindSubjectIdsCommand): Promise<string[]>;
}

export const TAG_COMMON_PORT: PortToken<ITagCommonPort> = Symbol('TAG_COMMON_PORT');
