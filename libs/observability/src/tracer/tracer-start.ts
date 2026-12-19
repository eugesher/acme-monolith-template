import type { NodeSDK } from '@opentelemetry/sdk-node';

import { TracerSetupModule } from './tracer-setup.module';
import { TracerHelper } from './tracer.helper';

const sdk: NodeSDK | null = TracerHelper.start();

TracerSetupModule.track(sdk);
