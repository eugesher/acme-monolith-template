export interface IE2ERedis {
  call(command: string, ...args: string[]): Promise<unknown>;
}
