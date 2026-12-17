import type { INoteWriteUpdateQuery } from '../types';

export interface INoteWriteRepositoryPort {
  update(query: INoteWriteUpdateQuery): Promise<boolean>;
}

export const NOTE_WRITE_REPOSITORY_PORT = Symbol('NOTE_WRITE_REPOSITORY_PORT');
