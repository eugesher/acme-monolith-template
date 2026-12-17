import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

import { RedactingTraceExporter } from '../redacting-trace.exporter';

describe('RedactingTraceExporter', () => {
  describe('export', () => {
    it('redacts the spans and passes them on with the callback', () => {
      const send = jest.spyOn(OTLPTraceExporter.prototype, 'export').mockReturnValue();
      const span = {
        attributes: { 'db.system.name': 'mysql' },
        events: [],
        status: { code: 2, message: "Duplicate entry 'ann@example.com' for key 'uq'" },
      };
      const onExported = jest.fn();
      const exporter = new RedactingTraceExporter();

      exporter.export([span] as never, onExported);

      expect(send).toHaveBeenCalledWith(
        [{ attributes: { 'db.system.name': 'mysql' }, events: [], status: { code: 2 } }],
        onExported,
      );
    });
  });
});
