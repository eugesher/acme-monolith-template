import { TagAggregate } from '../aggregates/tag.aggregate';
import type {
  ITagCreateCandidate,
  ITagCreateCandidateInit,
  ITagCreateLoggerPayload,
  ITagReconstitute,
} from '../types';

export class TagCreateModel extends TagAggregate {
  public static initCandidate(proposal: ITagCreateCandidateInit): ITagCreateCandidate {
    const { name } = proposal;
    const validName = TagCreateModel.validName(name);

    return { name: validName };
  }

  public static reconstitute(this: void, record: ITagReconstitute): TagCreateModel {
    return new TagCreateModel(record);
  }

  public toLoggerPayload(): ITagCreateLoggerPayload {
    return { id: this.id, name: this.name };
  }
}
