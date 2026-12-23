export interface IIdempotencyKeyCandidateInit {
  scope: string;
  key: string;
  requestFingerprint: string;
}
