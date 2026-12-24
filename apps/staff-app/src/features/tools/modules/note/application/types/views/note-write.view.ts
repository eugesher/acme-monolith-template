import type { INoteSnapshot } from '../../../domain';

export interface INoteWriteView {
  previous: INoteSnapshot;
  note: INoteSnapshot;
  isChanged: boolean;
}
