import type {
  IIdempotencyCoreCompleteUpdatePayload,
  IIdempotencyCoreCompleteUpdatePayloadBuild,
} from '../types';

export class IdempotencyCoreCompleteModel {
  public static toUpdatePayload(
    params: IIdempotencyCoreCompleteUpdatePayloadBuild,
  ): IIdempotencyCoreCompleteUpdatePayload {
    const { claimId, response } = params;
    const responseBody = JSON.stringify(response);

    return { claimId, responseBody };
  }
}
