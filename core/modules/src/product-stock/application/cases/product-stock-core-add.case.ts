import {
  ProductStockCoreProductNotFoundException,
  type IProductStockCoreAddCommand,
  type IProductStockCoreOnHandView,
} from '@acme-core/contracts/product-stock';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type {
  IProductStockCoreLedgerAppendAddedCommand,
  IProductStockCoreLedgerPort,
  IProductStockCoreRepositoryPort,
} from '../../outbound';

export class ProductStockCoreAddCase {
  constructor(
    private readonly repository: IProductStockCoreRepositoryPort,
    private readonly ledger: IProductStockCoreLedgerPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductStockCoreAddCommand): Promise<IProductStockCoreOnHandView> {
    return await this.transaction.run(() => this.add(command));
  }

  private async add(command: IProductStockCoreAddCommand): Promise<IProductStockCoreOnHandView> {
    const { productId, quantity, actorType, actorId } = command;
    const productStocks = await this.repository.lockMany([productId]);
    const productStock = productStocks.at(0);

    if (!productStock) {
      throw new ProductStockCoreProductNotFoundException(productId);
    }

    productStock.add(quantity);

    const { sku, onHand } = productStock.toSnapshot();
    const [movement] = await this.repository.append([productStock]);

    this.transaction.afterCommit(() =>
      this.announce({ movement, productId, sku, quantity, actorType, actorId }),
    );

    return { productId, onHand };
  }

  private async announce(command: IProductStockCoreLedgerAppendAddedCommand): Promise<void> {
    const { movement, productId, quantity } = command;

    await this.ledger.appendAdded(command);

    this.logger.info({ id: movement.id, productId, quantity }, 'Product restocked');
  }
}
