import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

import { SpanRedactHelper } from '../helpers/span-redact.helper';

export class RedactingTraceExporter extends OTLPTraceExporter {
  public override export(...args: Parameters<OTLPTraceExporter['export']>): void {
    const [spans] = args;

    spans.forEach((span) => SpanRedactHelper.redact(span));

    super.export(...args);
  }
}
