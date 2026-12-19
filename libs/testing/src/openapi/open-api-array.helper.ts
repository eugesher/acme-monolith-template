import type { OpenAPIObject, PathItemObject } from '@nestjs/swagger';

export class OpenApiArrayHelper {
  private static readonly METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;

  public static arrayResponses(document: OpenAPIObject): string[] {
    return Object.entries(document.paths).flatMap(([path, pathItem]: [string, PathItemObject]) =>
      OpenApiArrayHelper.METHODS.flatMap((method) =>
        Object.entries(pathItem[method]?.responses ?? {})
          .filter(([, response]) => OpenApiArrayHelper.isArray(response))
          .map(([status]) => `${method.toUpperCase()} ${path} ${status}`),
      ),
    );
  }

  private static isArray(response: unknown): boolean {
    const { content = {} } = response as { content?: Record<string, { schema?: unknown }> };

    return Object.values(content).some(
      ({ schema }) => (schema as { type?: string } | undefined)?.type === 'array',
    );
  }
}
