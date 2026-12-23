import { PinoLogger } from 'nestjs-pino';
import type { FactoryProvider } from '@nestjs/common';

import type { PortToken } from '@acme-libs/toolkit';

type Dependency<T> = PortToken<T> | (abstract new (...args: never[]) => T);
type Dependencies<TArgs extends readonly unknown[]> = {
  readonly [Index in keyof TArgs]: Dependency<TArgs[Index]>;
};

export class ApplicationProviderHelper {
  public static create<TArgs extends unknown[], TService>(
    useClass: new (...args: TArgs) => TService,
    dependencies: Dependencies<TArgs>,
  ): FactoryProvider<TService> {
    return {
      provide: useClass,
      inject: [...dependencies],
      useFactory: (...args: TArgs): TService => {
        args
          .filter((argument) => argument instanceof PinoLogger)
          .forEach((logger) => logger.setContext(useClass.name));

        return new useClass(...args);
      },
    };
  }
}
