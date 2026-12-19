import { HealthUptimeAdapter } from '../health-uptime.adapter';

describe('HealthUptimeAdapter', () => {
  it('reports the uptime of the process in milliseconds', () => {
    jest.spyOn(process, 'uptime').mockReturnValue(12.5);

    const milliseconds = new HealthUptimeAdapter().milliseconds();

    expect(milliseconds).toBe(12_500);
  });
});
