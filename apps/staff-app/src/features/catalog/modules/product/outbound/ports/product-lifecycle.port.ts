import type { IProductLifecycleArchiveCommand, IProductLifecycleArchiveView } from '../types';

export interface IProductLifecyclePort {
  archive(command: IProductLifecycleArchiveCommand): Promise<IProductLifecycleArchiveView>;
}

export const PRODUCT_LIFECYCLE_PORT = Symbol('PRODUCT_LIFECYCLE_PORT');
