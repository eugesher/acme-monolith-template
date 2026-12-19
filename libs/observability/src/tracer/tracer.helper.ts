import { diag, DiagConsoleLogger, DiagLogLevel, type Span } from '@opentelemetry/api';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_HTTP_ROUTE,
  ATTR_SERVICE_NAME,
} from '@opentelemetry/semantic-conventions';
import { register } from 'import-in-the-middle/register-hooks.mjs';
import type { ClientRequest, IncomingMessage } from 'http';

import { RedactingTraceExporter } from './redacting-trace.exporter';

export class TracerHelper {
  public static start(): NodeSDK | null {
    if (process.env.OTEL_SDK_DISABLED !== 'false') {
      return null;
    }

    if (process.env.OTEL_DIAG_LOG_LEVEL === 'debug') {
      diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
    }

    register({ include: ['http', 'https'] });

    const resource = resourceFromAttributes({
      [ATTR_SERVICE_NAME]: process.env.OTEL_SERVICE_NAME ?? 'unknown-service',
      [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: process.env.NODE_ENV ?? 'development',
    });
    const traceExporter = new RedactingTraceExporter();
    const autoInstrumentations = getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-http': {
        applyCustomAttributesOnSpan: (span, request) => TracerHelper.nameByRoute(span, request),
      },
      '@opentelemetry/instrumentation-mysql2': { maskStatement: true },
      '@opentelemetry/instrumentation-ioredis': {
        dbStatementSerializer: (commandName) => commandName,
      },
    });
    const sdk = new NodeSDK({ resource, traceExporter, instrumentations: [autoInstrumentations] });

    sdk.start();

    return sdk;
  }

  private static nameByRoute(span: Span, request: ClientRequest | IncomingMessage): void {
    const { route } = request as { route?: { path: string } };

    if (route === undefined) {
      return;
    }

    span.setAttribute(ATTR_HTTP_ROUTE, route.path);
    span.updateName(`${request.method} ${route.path}`);
  }
}
