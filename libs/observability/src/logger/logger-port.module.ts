import { Global, Module, type ExistingProvider } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

import { LOGGER_PORT, type ILoggerPort } from '@acme-libs/contracts/observability';

@Global()
@Module({
  exports: [LOGGER_PORT],
  providers: [
    { provide: LOGGER_PORT, useExisting: PinoLogger } satisfies ExistingProvider<ILoggerPort>,
  ],
})
export class LoggerPortModule {}
