import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  IDEMPOTENCY_CORE_PORT,
  IdempotencyCoreClaimOutcomeEnum,
  type IIdempotencyCorePort,
  type IIdempotencyCoreRefusedView,
} from '@acme-core/contracts/idempotency';

import {
  PRODUCT_STOCK_IDEMPOTENCY_PORT,
  ProductStockIdempotencyOutcomeEnum,
  type IProductStockIdempotencyClaimCommand,
  type IProductStockIdempotencyClaimedView,
  type IProductStockIdempotencyCompleteCommand,
  type IProductStockIdempotencyInFlightView,
  type IProductStockIdempotencyMismatchView,
  type IProductStockIdempotencyPort,
  type IProductStockIdempotencyReleaseCommand,
  type IProductStockIdempotencyReplayView,
} from '../../outbound';

@Injectable()
export class ProductStockIdempotencyCoreAdapter implements IProductStockIdempotencyPort {
  public static readonly PROVIDER: ClassProvider<IProductStockIdempotencyPort> = {
    provide: PRODUCT_STOCK_IDEMPOTENCY_PORT,
    useClass: ProductStockIdempotencyCoreAdapter,
  };

  private static readonly OUTCOMES: Record<
    IIdempotencyCoreRefusedView['outcome'],
    (IProductStockIdempotencyInFlightView | IProductStockIdempotencyMismatchView)['outcome']
  > = {
    [IdempotencyCoreClaimOutcomeEnum.IN_FLIGHT]: ProductStockIdempotencyOutcomeEnum.IN_FLIGHT,
    [IdempotencyCoreClaimOutcomeEnum.MISMATCH]: ProductStockIdempotencyOutcomeEnum.MISMATCH,
  };
  private static readonly SCOPE_PREFIX = 'staff';

  constructor(
    @Inject(IDEMPOTENCY_CORE_PORT)
    private readonly idempotency: IIdempotencyCorePort,
  ) {}

  public async claim<T>(
    command: IProductStockIdempotencyClaimCommand,
  ): Promise<
    | IProductStockIdempotencyClaimedView
    | IProductStockIdempotencyInFlightView
    | IProductStockIdempotencyMismatchView
    | IProductStockIdempotencyReplayView<T>
  > {
    const { staffUserId, key, body } = command;
    const scope = ProductStockIdempotencyCoreAdapter.toScope(staffUserId);
    const coreClaim = await this.idempotency.claim({ scope, key, body });

    if (coreClaim.outcome === IdempotencyCoreClaimOutcomeEnum.CLAIMED) {
      return { outcome: ProductStockIdempotencyOutcomeEnum.CLAIMED, claimId: coreClaim.claimId };
    }

    if (coreClaim.outcome === IdempotencyCoreClaimOutcomeEnum.REPLAY) {
      return {
        outcome: ProductStockIdempotencyOutcomeEnum.REPLAY,
        storedResponse: coreClaim.storedResponse as T,
      };
    }

    return { outcome: ProductStockIdempotencyCoreAdapter.OUTCOMES[coreClaim.outcome] };
  }

  public async complete(command: IProductStockIdempotencyCompleteCommand): Promise<void> {
    const { staffUserId, key, claimId, response } = command;
    const scope = ProductStockIdempotencyCoreAdapter.toScope(staffUserId);

    await this.idempotency.complete({ scope, key, claimId, response });
  }

  public async release(command: IProductStockIdempotencyReleaseCommand): Promise<void> {
    const { staffUserId, key, claimId } = command;
    const scope = ProductStockIdempotencyCoreAdapter.toScope(staffUserId);

    await this.idempotency.release({ scope, key, claimId });
  }

  private static toScope(staffUserId: string): string {
    return `${ProductStockIdempotencyCoreAdapter.SCOPE_PREFIX}:${staffUserId}`;
  }
}
