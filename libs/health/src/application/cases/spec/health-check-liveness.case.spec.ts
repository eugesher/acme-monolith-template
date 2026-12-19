import { AppNameEnum } from '@acme-libs/kernel';

import { HealthCheckLivenessCase } from '../health-check-liveness.case';

describe('HealthCheckLivenessCase', () => {
  describe('execute', () => {
    it('names the deployable and reports whole milliseconds of uptime', () => {
      const checkLivenessCase = new HealthCheckLivenessCase(AppNameEnum.CUSTOMER_APP, {
        milliseconds: () => 42_900.7,
      });

      const view = checkLivenessCase.execute();

      expect(view).toEqual({ status: 'ok', app: 'customer-app', uptimeMs: 42_900 });
    });
  });
});
