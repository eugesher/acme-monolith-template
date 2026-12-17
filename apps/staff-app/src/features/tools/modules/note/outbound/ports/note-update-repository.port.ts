import type { INoteUpdateInsertRevisionQuery } from '../types';

export interface INoteUpdateRepositoryPort {
  insertRevision(query: INoteUpdateInsertRevisionQuery): Promise<void>;
}

export const NOTE_UPDATE_REPOSITORY_PORT = Symbol('NOTE_UPDATE_REPOSITORY_PORT');
