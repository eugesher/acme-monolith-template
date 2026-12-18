describe('time zone', () => {
  it('runs the unit tests in UTC, the time zone of the unit config', () => {
    const timeZone = {
      name: Intl.DateTimeFormat().resolvedOptions().timeZone,
      offsetsInMinutes: ['2026-01-15T12:00:00Z', '2026-07-15T12:00:00Z'].map((date) =>
        new Date(date).getTimezoneOffset(),
      ),
    };

    expect(timeZone).toEqual({ name: 'UTC', offsetsInMinutes: [0, 0] });
  });
});
