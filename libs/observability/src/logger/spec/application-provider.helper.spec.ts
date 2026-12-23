import { PinoLogger } from 'nestjs-pino';

import type { PortToken } from '@acme-libs/toolkit';

import { ApplicationProviderHelper } from '../application-provider.helper';

interface IClockPort {
  now(): string;
}

interface ILogPort {
  info(message: string): void;
}

class GreetCase {
  constructor(
    public readonly clock: IClockPort,
    public readonly logger: ILogPort,
  ) {}
}

describe('ApplicationProviderHelper', () => {
  const clockPort: PortToken<IClockPort> = Symbol('CLOCK_PORT');
  const logPort: PortToken<ILogPort> = Symbol('LOG_PORT');

  describe('create', () => {
    it('provides the class under itself and injects its dependencies in the order of the constructor', () => {
      const provider = ApplicationProviderHelper.create(GreetCase, [clockPort, logPort]);

      expect(provider.provide).toBe(GreetCase);
      expect(provider.inject).toEqual([clockPort, logPort]);
    });

    it('builds the class from the injected dependencies', () => {
      const provider = ApplicationProviderHelper.create(GreetCase, [clockPort, logPort]);
      const clock = { now: jest.fn() };
      const logger = { info: jest.fn() };

      const greetCase = provider.useFactory(clock, logger) as GreetCase;

      expect(greetCase).toBeInstanceOf(GreetCase);
      expect(greetCase.clock).toBe(clock);
      expect(greetCase.logger).toBe(logger);
    });

    it('puts the name of the class into the context of an injected Pino logger', () => {
      const provider = ApplicationProviderHelper.create(GreetCase, [clockPort, logPort]);
      const logger = new PinoLogger({});
      const setContext = jest.spyOn(logger, 'setContext');

      const greetCase = provider.useFactory({ now: jest.fn() }, logger) as GreetCase;

      expect(greetCase.logger).toBe(logger);
      expect(setContext).toHaveBeenCalledWith('GreetCase');
    });
  });
});
