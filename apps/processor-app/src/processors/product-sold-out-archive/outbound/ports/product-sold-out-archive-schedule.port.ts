import type { IProductSoldOutArchiveScheduleRegisterCommand } from '../types';

export interface IProductSoldOutArchiveSchedulePort {
  register(command: IProductSoldOutArchiveScheduleRegisterCommand): Promise<void>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT',
);
