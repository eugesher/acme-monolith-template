import { AppNameEnum } from '@acme-libs/kernel';

import { HealthCheckLivenessCase } from '../health-check-liveness.case';

describe('HealthCheckLivenessCase', () => {
  describe('execute', () => {
    it('names the deployable and reports whole seconds of uptime', () => {
      const checkLivenessCase = new HealthCheckLivenessCase(AppNameEnum.CUSTOMER_APP, {
        seconds: () => 42.9,
      });

      const view = checkLivenessCase.execute();

      expect(view).toEqual({ status: 'ok', app: 'customer-app', uptimeSeconds: 42 });
    });
  });
});
