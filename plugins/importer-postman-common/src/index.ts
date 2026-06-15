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
  return {};
}

export function toArray<T>(value: unknown): T[] {
  if (Object.prototype.toString.call(value) === "[object Array]") return value as T[];
  return [];
}

export function deleteUndefinedAttrs<T>(obj: T): T {
  if (Array.isArray(obj) && obj != null) {
    return obj.map(deleteUndefinedAttrs) as T;
  }
  if (typeof obj === "object" && obj != null) {
    return Object.fromEntries(
      Object.entries(obj)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, deleteUndefinedAttrs(v)]),
    ) as T;
  }
  return obj;
}

/** Recursively render all nested object properties */
export function convertTemplateSyntax<T>(
  obj: T,
  transformExpr: (expr: string) => string = (expr) => expr.trim(),
): T {
  if (typeof obj === "string") {
    return obj.replace(
      /{{\s*(_\.)?([^}]*)\s*}}/g,
      (_m, _dot, expr) => `\${[${transformExpr(expr)}]}`,
    ) as T;
  }
  if (Array.isArray(obj) && obj != null) {
    return obj.map((item) => convertTemplateSyntax(item, transformExpr)) as T;
  }
  if (typeof obj === "object" && obj != null) {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [k, convertTemplateSyntax(v, transformExpr)]),
    ) as T;
  }
  return obj;
}

export function createIdGenerator(): (model: string) => string {
  const idCount: Partial<Record<string, number>> = {};
  return (model: string): string => {
    idCount[model] = (idCount[model] ?? -1) + 1;
    return `GENERATE_ID::${model.toUpperCase()}_${idCount[model]}`;
  };
}
