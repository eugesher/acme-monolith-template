import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type {
  INoteListQuery,
  INoteListRevisionsQuery,
  INoteOwnedQuery,
  INoteRevisionView,
  INoteSummaryView,
  INoteView,
} from '../types';

export interface INoteReadRepositoryPort {
  list(query: INoteListQuery): Promise<[INoteSummaryView[], number]>;
  listRevisions(query: INoteListRevisionsQuery): Promise<[INoteRevisionView[], number]>;
  findOwned(query: INoteOwnedQuery): Promise<Nullable<INoteView>>;
}

export const NOTE_READ_REPOSITORY_PORT: PortToken<INoteReadRepositoryPort> = Symbol(
  'NOTE_READ_REPOSITORY_PORT',
);
