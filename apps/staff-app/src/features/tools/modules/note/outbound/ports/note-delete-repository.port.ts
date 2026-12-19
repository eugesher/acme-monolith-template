import type { INoteDeleteQuery } from '../types';

export interface INoteDeleteRepositoryPort {
  delete(query: INoteDeleteQuery): Promise<boolean>;
}

export const NOTE_DELETE_REPOSITORY_PORT = Symbol('NOTE_DELETE_REPOSITORY_PORT');
