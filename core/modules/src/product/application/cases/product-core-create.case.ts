import {
  ProductCoreSkuTakenException,
  type IProductCoreCreateCommand,
  type IProductCoreView,
} from '@acme-core/contracts/product';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { ProductAggregate, type IProductSnapshot } from '../../domain';
import type { IProductCoreLedgerPort, IProductCoreRepositoryPort } from '../../outbound';

export class ProductCoreCreateCase {
  constructor(
    private readonly repository: IProductCoreRepositoryPort,
    private readonly ledger: IProductCoreLedgerPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductCoreCreateCommand): Promise<IProductCoreView> {
    return await this.transaction.run(() => this.create(command));
  }

  private async create(command: IProductCoreCreateCommand): Promise<IProductCoreView> {
    const { sku, name } = command;
    const candidate = ProductAggregate.initCandidate({ sku, name });
    const createdProduct = await this.repository.insert(candidate);

    if (!createdProduct) {
      throw new ProductCoreSkuTakenException(sku);
    }

    const product = createdProduct.toSnapshot();

    this.transaction.afterCommit(() => this.announce(command, product));

    return product;
  }

  private async announce(
    command: IProductCoreCreateCommand,
    product: IProductSnapshot,
  ): Promise<void> {
    const { actorType, actorId } = command;
    const { id, sku } = product;

    await this.ledger.appendCreated({ product, actorType, actorId });

    this.logger.info({ id, sku }, 'Product created');
  }
}
