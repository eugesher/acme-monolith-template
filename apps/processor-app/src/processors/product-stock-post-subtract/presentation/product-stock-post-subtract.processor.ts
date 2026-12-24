import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Job, JobsOptions } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { JobFailureHelper } from '@acme-libs/toolkit';
import { ProductStockPostSubtractQueue } from '@acme-core/queues';
import { PRODUCT_CORE_PORT, type IProductCorePort } from '@acme-core/contracts/product';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

@Processor(ProductStockPostSubtractQueue.NAME)
export class ProductStockPostSubtractProcessor extends WorkerHost {
  constructor(
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
    @InjectPinoLogger(ProductStockPostSubtractProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  public async process(job: Job<IProductStockPostSubtractQueuePayload>): Promise<void> {
    const { data } = job;
    const { productIds, actorType, actorId, correlationId } = data;

    await CorrelationContextHelper.run(
      () => this.product.archiveSoldOut({ productIds, actorType, actorId }),
      correlationId,
    );
  }

  @OnWorkerEvent('failed')
  public async onWorkerFailed(
    job: Job<IProductStockPostSubtractQueuePayload>,
    error: Error,
  ): Promise<void> {
    const { data, attemptsMade, opts } = job;
    const { productIds, correlationId } = data;
    const { attempts } = opts as Required<Pick<JobsOptions, 'attempts'>>;

    await CorrelationContextHelper.run(() => {
      JobFailureHelper.report({
        logger: this.logger,
        label: 'Post-subtract check',
        context: { productIds },
        attempt: attemptsMade,
        attempts,
        error,
      });

      return Promise.resolve();
    }, correlationId);
  }
}
