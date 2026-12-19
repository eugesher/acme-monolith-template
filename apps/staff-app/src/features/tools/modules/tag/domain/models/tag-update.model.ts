import { TagAggregate } from '../aggregates/tag.aggregate';
import type {
  ITagReconstitute,
  ITagUpdate,
  ITagUpdateLoggerPayload,
  ITagUpdatePayload,
} from '../types';

export class TagUpdateModel extends TagAggregate {
  public static reconstitute(this: void, record: ITagReconstitute): TagUpdateModel {
    return new TagUpdateModel(record);
  }

  public update(changes: ITagUpdate): boolean {
    const { name } = changes;
    const validName = name === undefined ? this.name : TagUpdateModel.validName(name);

    if (validName === this.name) {
      return false;
    }

    this.name = validName;

    return true;
  }

  public toUpdatePayload(): ITagUpdatePayload {
    return { id: this.id, name: this.name };
  }

  public toLoggerPayload(): ITagUpdateLoggerPayload {
    return { id: this.id, name: this.name };
  }
}
