import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT,
  type IProductSoldOutArchiveSchedulePort,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveScheduleCase {
  private static readonly PATTERN = '*/5 * * * *';

  constructor(
    @Inject(PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT)
    private readonly schedule: IProductSoldOutArchiveSchedulePort,
    @InjectPinoLogger(ProductSoldOutArchiveScheduleCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(): Promise<void> {
    const pattern = ProductSoldOutArchiveScheduleCase.PATTERN;

    await this.schedule.register({ pattern });

    this.logger.info({ pattern }, 'Sold-out archive scheduled');
  }
}
