import {
  ATTR_DB_SYSTEM_NAME,
  ATTR_EXCEPTION_MESSAGE,
  ATTR_EXCEPTION_STACKTRACE,
  ATTR_EXCEPTION_TYPE,
  DB_SYSTEM_NAME_VALUE_MYSQL,
} from '@opentelemetry/semantic-conventions';
import type { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

type ExportedSpan = Parameters<OTLPTraceExporter['export']>[0][number];
type EventAttributes = ExportedSpan['events'][number]['attributes'];

export class SpanRedactHelper {
  private static readonly MYSQL_CODE_PATTERN = /^ER_/;

  public static redact(span: ExportedSpan): void {
    const isMysqlSpan = span.attributes[ATTR_DB_SYSTEM_NAME] === DB_SYSTEM_NAME_VALUE_MYSQL;
    const mysqlFailures = span.events
      .map(({ attributes }) => attributes)
      .filter((attributes) => SpanRedactHelper.isMysqlFailure(attributes));

    mysqlFailures.forEach((attributes) => SpanRedactHelper.redactFailure(attributes));

    if (isMysqlSpan || mysqlFailures.length > 0) {
      delete span.status.message;
    }
  }

  private static isMysqlFailure(
    attributes: EventAttributes,
  ): attributes is NonNullable<EventAttributes> {
    const code = attributes?.[ATTR_EXCEPTION_TYPE];

    return typeof code === 'string' && SpanRedactHelper.MYSQL_CODE_PATTERN.test(code);
  }

  private static redactFailure(attributes: NonNullable<EventAttributes>): void {
    const code = String(attributes[ATTR_EXCEPTION_TYPE]);
    const message = String(attributes[ATTR_EXCEPTION_MESSAGE]);
    const stack = String(attributes[ATTR_EXCEPTION_STACKTRACE]);

    attributes[ATTR_EXCEPTION_MESSAGE] = code;
    attributes[ATTR_EXCEPTION_STACKTRACE] = stack.replaceAll(message, () => code);
  }
}
