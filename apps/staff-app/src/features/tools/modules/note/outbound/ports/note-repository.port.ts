import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { INoteCandidate, NoteAggregate } from '../../domain';
import type { INoteOwnedQuery } from '../types';

export interface INoteRepositoryPort {
  findOwned(query: INoteOwnedQuery): Promise<Nullable<NoteAggregate>>;
  lockOwned(query: INoteOwnedQuery): Promise<Nullable<NoteAggregate>>;
  insert(candidate: INoteCandidate): Promise<NoteAggregate>;
  update(note: NoteAggregate): Promise<Nullable<NoteAggregate>>;
  delete(note: NoteAggregate): Promise<void>;
}

export const NOTE_REPOSITORY_PORT: PortToken<INoteRepositoryPort> = Symbol('NOTE_REPOSITORY_PORT');
