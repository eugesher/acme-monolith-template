import type { IncomingMessage, ServerResponse } from 'http';

interface IE2EArrayBodyResponse extends ServerResponse {
  send: (body?: unknown) => unknown;
}

export class E2EArrayBodyRecorder {
  private static readonly ANSWERS: string[] = [];

  public static record(
    request: IncomingMessage,
    response: IE2EArrayBodyResponse,
    next: () => void,
  ): void {
    const send = response.send.bind(response);

    response.send = (body?: unknown): unknown => {
      if (E2EArrayBodyRecorder.isJsonArray(response, body)) {
        E2EArrayBodyRecorder.ANSWERS.push(
          `${request.method} ${request.url} ${response.statusCode}`,
        );
      }

      return send(body);
    };

    next();
  }

  public static extract(): string[] {
    return E2EArrayBodyRecorder.ANSWERS.splice(0);
  }

  private static isJsonArray(response: ServerResponse, body: unknown): boolean {
    const type = String(response.getHeader('content-type') ?? '');

    return type.includes('json') && typeof body === 'string' && body.trimStart().startsWith('[');
  }
}
