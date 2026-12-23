import type { Maybe } from '@acme-libs/toolkit';

interface IStartE2EAttribute {
  key: string;
  value: { stringValue?: string; boolValue?: boolean };
}

interface IStartE2ESpan {
  name: string;
  traceId: string;
  attributes: IStartE2EAttribute[];
  events?: { name: string; attributes: IStartE2EAttribute[] }[];
}

interface IStartE2EResourceSpans {
  resource: { attributes: IStartE2EAttribute[] };
  scopeSpans: { scope: { name: string }; spans: IStartE2ESpan[] }[];
}

interface IStartE2ETraceAnswer {
  result?: { resourceSpans: IStartE2EResourceSpans[] };
}

export interface IStartE2ETrace {
  service: unknown;
  environment: unknown;
  traceId: string;
  name: string;
  attributes: Record<string, unknown>;
  events: Record<string, unknown>[];
}

export class StartE2ETraces {
  private static readonly JAEGER_URL = 'http://127.0.0.1:16687';
  private static readonly OWN_SCOPE = '@acme-libs/';
  private static readonly POLL_INTERVAL_MS = 200;
  private static readonly POLL_ATTEMPTS = 50;

  public static async since(service: string, startedAt: Date): Promise<IStartE2ETrace[]> {
    for (let attempt = 1; attempt <= StartE2ETraces.POLL_ATTEMPTS; attempt++) {
      const query = new URLSearchParams({
        'query.service_name': service,
        'query.start_time_min': startedAt.toISOString(),
        'query.start_time_max': new Date().toISOString(),
      });
      const response = await fetch(`${StartE2ETraces.JAEGER_URL}/api/v3/traces?${query}`);
      const { result } = (await response.json()) as IStartE2ETraceAnswer;

      if (result) {
        return result.resourceSpans.flatMap((spans) => StartE2ETraces.toTraces(spans));
      }

      await new Promise((resolve) => setTimeout(resolve, StartE2ETraces.POLL_INTERVAL_MS));
    }

    throw new Error(`Timed out waiting for the traces of ${service}`);
  }

  private static toTraces(resourceSpans: IStartE2EResourceSpans): IStartE2ETrace[] {
    const { resource, scopeSpans } = resourceSpans;
    const resourceAttributes = StartE2ETraces.valuesOf(resource.attributes);

    const ownScopeSpans = scopeSpans.filter(({ scope }) =>
      scope.name.startsWith(StartE2ETraces.OWN_SCOPE),
    );

    return ownScopeSpans.flatMap(({ spans }) =>
      spans.map(({ traceId, name, attributes, events = [] }) => ({
        service: resourceAttributes['service.name'],
        environment: resourceAttributes['deployment.environment.name'],
        traceId,
        name,
        attributes: StartE2ETraces.valuesOf(attributes),
        events: events.map((event) => StartE2ETraces.valuesOf(event.attributes)),
      })),
    );
  }

  private static valuesOf(attributes: IStartE2EAttribute[]): Record<string, Maybe<unknown>> {
    return Object.fromEntries(
      attributes.map(({ key, value }) => [key, value.stringValue ?? value.boolValue]),
    );
  }
}
