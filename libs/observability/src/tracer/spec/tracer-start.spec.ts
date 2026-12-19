import '../tracer-start';
import { TracerSetupModule } from '../tracer-setup.module';
import { TracerHelper } from '../tracer.helper';

jest.mock('../tracer.helper', () => {
  const sdk = {
    isShutDown: false,
    shutdown: () => {
      sdk.isShutDown = true;

      return Promise.resolve();
    },
  };

  return { TracerHelper: { start: () => sdk } };
});

describe('tracer-start', () => {
  it('hands the started SDK to TracerSetupModule, which shuts it down with the app', async () => {
    const tracer = new TracerSetupModule();

    await tracer.onApplicationShutdown();

    expect(TracerHelper.start()).toHaveProperty('isShutDown', true);
  });
});
