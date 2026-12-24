export interface IIdempotencyCorePurgeCommand {
  ttlHours: number;
  inFlightTtlMinutes: number;
}
