import { TagAggregate } from '../aggregates/tag.aggregate';
import type { ITagDeleteLoggerPayload, ITagReconstitute } from '../types';

export class TagDeleteModel extends TagAggregate {
  public static reconstitute(this: void, record: ITagReconstitute): TagDeleteModel {
    return new TagDeleteModel(record);
  }

  public toLoggerPayload(): ITagDeleteLoggerPayload {
    return { id: this.id };
  }
}
