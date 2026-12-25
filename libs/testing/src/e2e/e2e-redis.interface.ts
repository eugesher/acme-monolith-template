export interface IE2ERedis {
  readonly status: string;
  call(command: string, ...args: string[]): Promise<unknown>;
  once(event: 'ready', listener: () => void): unknown;
}
