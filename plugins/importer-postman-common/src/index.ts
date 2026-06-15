/**
 * Shared utilities for Postman importer plugins.
 */

export function parseJSONToRecord<T>(jsonStr: string): Record<string, T> | null {
  try {
    return toRecord(JSON.parse(jsonStr));
  } catch {
    return null;
  }
}

export function toRecord<T>(value: unknown): Record<string, T> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, T>;
  }
  return {} as Record<string, T>;
}

export function toArray<T>(value: unknown): T[] {
  if (Object.prototype.toString.call(value) === "[object Array]") return value as T[];
  return [] as T[];
}

/** Recursively convert Postman template syntax `{{ var }}` to Yaak syntax `${[var]}` */
export function convertTemplateSyntax<T>(obj: T): T {
  if (typeof obj === "string") {
    return obj.replace(
      /{{\s*(_\.)?([^}]*)\s*}}/g,
      (_m, _dot, expr) => `\${[${expr.trim().replace(/^vault:/, "")}]}`,
    ) as T;
  }
  if (Array.isArray(obj) && obj != null) {
    return obj.map(convertTemplateSyntax) as T;
  }
  if (typeof obj === "object" && obj != null) {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [
        k,
        convertTemplateSyntax(v),
      ]),
    ) as T;
  }
  return obj;
}

export function deleteUndefinedAttrs<T>(obj: T): T {
  if (Array.isArray(obj) && obj != null) {
    return obj.map(deleteUndefinedAttrs) as T;
  }
  if (typeof obj === "object" && obj != null) {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, deleteUndefinedAttrs(v)]),
    ) as T;
  }
  return obj;
}

/**
 * Create a scoped `generateId` function with its own counter.
 * Each importer should call this once so that ID numbering
 * does not leak across different importer invocations.
 */
export function createGenerateId(): (model: string) => string {
  const idCount: Partial<Record<string, number>> = {};
  return (model: string): string => {
    idCount[model] = (idCount[model] ?? -1) + 1;
    return `GENERATE_ID::${model.toUpperCase()}_${idCount[model]}`;
  };
}
