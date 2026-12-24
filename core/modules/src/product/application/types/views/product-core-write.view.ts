import type { IProductSnapshot } from '../../../domain';

export interface IProductCoreWriteView {
  previous: IProductSnapshot;
  product: IProductSnapshot;
  isChanged: boolean;
}
