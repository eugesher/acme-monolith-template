import type { Maybe } from '@acme-libs/toolkit';

import { NoteAggregate } from '../aggregates/note.aggregate';
import type { INoteDeleteLoggerPayload, INoteDeletePayload, INoteReconstitute } from '../types';

export class NoteDeleteModel extends NoteAggregate {
  public static reconstitute(this: void, record: INoteReconstitute): NoteDeleteModel {
    return new NoteDeleteModel(record);
  }

  public toDeletePayload(expectedVersion: Maybe<number>): INoteDeletePayload {
    return { id: this.id, versionAsRead: expectedVersion === undefined ? undefined : this.version };
  }

  public toLoggerPayload(): INoteDeleteLoggerPayload {
    return { id: this.id };
  }
}
