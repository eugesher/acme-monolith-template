import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  IDEMPOTENCY_CORE_PORT,
  IdempotencyCoreClaimOutcomeEnum,
  type IIdempotencyCorePort,
  type IIdempotencyCoreRefusedView,
} from '@acme-core/contracts/idempotency';

import {
  ORDER_IDEMPOTENCY_PORT,
  OrderIdempotencyOutcomeEnum,
  type IOrderIdempotencyClaimCommand,
  type IOrderIdempotencyClaimedView,
  type IOrderIdempotencyCompleteCommand,
  type IOrderIdempotencyInFlightView,
  type IOrderIdempotencyMismatchView,
  type IOrderIdempotencyPort,
  type IOrderIdempotencyReleaseCommand,
  type IOrderIdempotencyReplayView,
} from '../../outbound';

@Injectable()
export class OrderIdempotencyCoreAdapter implements IOrderIdempotencyPort {
  public static readonly PROVIDER: ClassProvider<IOrderIdempotencyPort> = {
    provide: ORDER_IDEMPOTENCY_PORT,
    useClass: OrderIdempotencyCoreAdapter,
  };

  private static readonly OUTCOMES: Record<
    IIdempotencyCoreRefusedView['outcome'],
    (IOrderIdempotencyInFlightView | IOrderIdempotencyMismatchView)['outcome']
  > = {
    [IdempotencyCoreClaimOutcomeEnum.IN_FLIGHT]: OrderIdempotencyOutcomeEnum.IN_FLIGHT,
    [IdempotencyCoreClaimOutcomeEnum.MISMATCH]: OrderIdempotencyOutcomeEnum.MISMATCH,
  };
  private static readonly SCOPE_PREFIX = 'customer';

  constructor(
    @Inject(IDEMPOTENCY_CORE_PORT)
    private readonly idempotency: IIdempotencyCorePort,
  ) {}

  public async claim<T>(
    command: IOrderIdempotencyClaimCommand,
  ): Promise<
    | IOrderIdempotencyClaimedView
    | IOrderIdempotencyInFlightView
    | IOrderIdempotencyMismatchView
    | IOrderIdempotencyReplayView<T>
  > {
    const { customerId, key, body } = command;
    const scope = OrderIdempotencyCoreAdapter.toScope(customerId);
    const coreClaim = await this.idempotency.claim({ scope, key, body });

    if (coreClaim.outcome === IdempotencyCoreClaimOutcomeEnum.CLAIMED) {
      return { outcome: OrderIdempotencyOutcomeEnum.CLAIMED, claimId: coreClaim.claimId };
    }

    if (coreClaim.outcome === IdempotencyCoreClaimOutcomeEnum.REPLAY) {
      return {
        outcome: OrderIdempotencyOutcomeEnum.REPLAY,
        storedResponse: coreClaim.storedResponse as T,
      };
    }

    return { outcome: OrderIdempotencyCoreAdapter.OUTCOMES[coreClaim.outcome] };
  }

  public async complete(command: IOrderIdempotencyCompleteCommand): Promise<void> {
    const { customerId, key, claimId, response } = command;
    const scope = OrderIdempotencyCoreAdapter.toScope(customerId);

    await this.idempotency.complete({ scope, key, claimId, response });
  }

  public async release(command: IOrderIdempotencyReleaseCommand): Promise<void> {
    const { customerId, key, claimId } = command;
    const scope = OrderIdempotencyCoreAdapter.toScope(customerId);

    await this.idempotency.release({ scope, key, claimId });
  }

  private static toScope(customerId: string): string {
    return `${OrderIdempotencyCoreAdapter.SCOPE_PREFIX}:${customerId}`;
  }
}
