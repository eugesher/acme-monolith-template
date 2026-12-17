import type { ITagCommonReplaceLinkPayload } from './tag-common-replace-link-payload.interface';

export interface ITagCommonReplaceChanges {
  readonly isChanged: boolean;
  readonly link: ITagCommonReplaceLinkPayload;
  readonly unlink: ITagCommonReplaceLinkPayload;
}
