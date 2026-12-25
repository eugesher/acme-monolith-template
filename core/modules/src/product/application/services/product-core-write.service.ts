import { OccRetryHelper, type Nullable } from '@acme-libs/toolkit';
import {
  ProductCoreNotFoundException,
  ProductCoreVersionConflictException,
  ProductCoreVersionMismatchException,
} from '@acme-core/contracts/product';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreRepositoryPort } from '../../outbound';
import type { IProductCoreWriteCommand, IProductCoreWriteView } from '../types';

type Mutate = (product: ProductAggregate) => boolean | Promise<boolean>;
type Announce = (writeView: IProductCoreWriteView) => void | Promise<void>;

class ProductCoreWriteConflictError extends Error {
  constructor(public readonly currentVersion: number) {
    super('The product changed since it was read');
  }
}

export class ProductCoreWriteService {
  private static readonly MAX_ATTEMPTS = 5;

  constructor(
    private readonly repository: IProductCoreRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async write(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    const { productId, expectedVersion } = command;

    return await OccRetryHelper.run(() => this.attempt(command, mutate, announce), {
      subject: 'Product',
      logger: this.logger,
      maxAttempts: expectedVersion === undefined ? ProductCoreWriteService.MAX_ATTEMPTS : 1,
      isConflict: (error): error is ProductCoreWriteConflictError =>
        error instanceof ProductCoreWriteConflictError,
      retryContext: (conflict) => ({ id: productId, version: conflict.currentVersion }),
      exhaustedContext: () => ({ id: productId }),
      onExhausted: ({ currentVersion }, attempts) => {
        if (expectedVersion !== undefined) {
          throw new ProductCoreVersionMismatchException(productId, currentVersion);
        }

        throw new ProductCoreVersionConflictException(productId, attempts, currentVersion);
      },
    });
  }

  public async writeLocked(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    return await this.transaction.run(() => this.changeLocked(command, mutate, announce));
  }

  private async attempt(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    const { productId } = command;
    const readProduct = await this.repository.findOne(productId);
    const product = this.ensureExpected(command, readProduct);
    const writeView = await this.transaction.run(() => this.change(product, mutate, announce));

    if (writeView) {
      return writeView;
    }

    const currentProduct = await this.repository.findOne(productId);

    if (!currentProduct) {
      throw new ProductCoreNotFoundException(productId);
    }

    throw new ProductCoreWriteConflictError(currentProduct.version);
  }

  private async changeLocked(
    command: IProductCoreWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<IProductCoreWriteView> {
    const { productId } = command;
    const lockedProduct = await this.repository.lockOne(productId);
    const product = this.ensureExpected(command, lockedProduct);
    const writeView = await this.change(product, mutate, announce);

    if (!writeView) {
      throw new Error(`Product ${productId} changed under its own lock`);
    }

    return writeView;
  }

  private async change(
    product: ProductAggregate,
    mutate: Mutate,
    announce: Announce,
  ): Promise<Nullable<IProductCoreWriteView>> {
    const previous = product.toSnapshot();
    const isChanged = await mutate(product);

    if (!isChanged) {
      return { previous, product: previous, isChanged };
    }

    const storedProduct = await this.repository.update(product);

    if (!storedProduct) {
      return null;
    }

    const writeView = { previous, product: storedProduct.toSnapshot(), isChanged };

    this.transaction.afterCommit(() => announce(writeView));

    return writeView;
  }

  private ensureExpected(
    command: IProductCoreWriteCommand,
    product: Nullable<ProductAggregate>,
  ): ProductAggregate {
    const { productId, expectedVersion } = command;

    if (!product) {
      throw new ProductCoreNotFoundException(productId);
    }

    if (!product.isExpectedVersion(expectedVersion)) {
      throw new ProductCoreVersionMismatchException(productId, product.version);
    }

    return product;
  }
}
