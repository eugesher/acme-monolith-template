import { ConfigService } from '@nestjs/config';

import { ConfigValueProvider } from '../config-value.provider';

describe('ConfigValueProvider', () => {
  describe('provide', () => {
    it('provides the token from ConfigService', () => {
      const token = Symbol('ITEM_ENQUEUE_RETRY_ATTEMPTS_TOKEN');

      const provider = ConfigValueProvider.provide({
        injectionToken: token,
        configProperty: 'ENQUEUE_RETRY_ATTEMPTS',
      });

      expect(provider).toMatchObject({ provide: token, inject: [ConfigService] });
    });

    it('reads the value of the property and fails when it is missing', () => {
      const config = { getOrThrow: jest.fn().mockReturnValue(5) };
      const provider = ConfigValueProvider.provide({
        injectionToken: Symbol('ITEM_ENQUEUE_RETRY_ATTEMPTS_TOKEN'),
        configProperty: 'ENQUEUE_RETRY_ATTEMPTS',
      });

      const value = provider.useFactory(config);

      expect(value).toBe(5);
      expect(config.getOrThrow).toHaveBeenCalledWith('ENQUEUE_RETRY_ATTEMPTS');
    });
  });
});
