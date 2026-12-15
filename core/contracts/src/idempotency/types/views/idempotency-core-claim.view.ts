import type { IdempotencyCoreClaimOutcomeEnum } from '../enums/idempotency-core-claim-outcome.enum';

export interface IIdempotencyCoreClaimedView {
  outcome: IdempotencyCoreClaimOutcomeEnum.CLAIMED;
  claimId: string;
}

export interface IIdempotencyCoreReplayView {
  outcome: IdempotencyCoreClaimOutcomeEnum.REPLAY;
  storedResponse: unknown;
}

export interface IIdempotencyCoreRefusedView {
  outcome: IdempotencyCoreClaimOutcomeEnum.IN_FLIGHT | IdempotencyCoreClaimOutcomeEnum.MISMATCH;
}

export type IIdempotencyCoreClaimView =
  IIdempotencyCoreClaimedView | IIdempotencyCoreReplayView | IIdempotencyCoreRefusedView;
