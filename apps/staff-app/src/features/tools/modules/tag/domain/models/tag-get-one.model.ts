import { TagAggregate } from '../aggregates/tag.aggregate';
import type { ITagReconstitute } from '../types';

export class TagGetOneModel extends TagAggregate {
  public static reconstitute(this: void, record: ITagReconstitute): TagGetOneModel {
    return new TagGetOneModel(record);
  }
}
