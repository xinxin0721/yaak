import type { Pair } from "../components/core/PairEditor";
import { generateId } from "./generateId";

/**
 * Merge URL path placeholders (e.g. /:id) into an existing list of URL parameters.
 * - Existing non-empty parameters are preserved as-is.
 * - Parameters whose name matches a placeholder get `readOnlyName: true`.
 * - New entries are created for placeholders not already present.
 * - Returns a stable key derived from placeholder name order, used to force-refresh the editor.
 */
export function mergeUrlPlaceholderParams(
  url: string,
  urlParameters: Pair[],
): { urlParameterPairs: Pair[]; urlParametersKey: string } {
  const placeholderNames = Array.from(url.matchAll(/\/(:[^/]+)/g)).map((m) => m[1] ?? "");
  const nonEmptyParameters = urlParameters.filter((p) => p.name || p.value);
  const items: Pair[] = [...nonEmptyParameters];
  for (const name of placeholderNames) {
    const item = items.find((p) => p.name === name);
    if (item) {
      item.readOnlyName = true;
    } else {
      items.push({ name, value: "", enabled: true, readOnlyName: true, id: generateId() });
    }
  }
  return { urlParameterPairs: items, urlParametersKey: placeholderNames.join(",") };
}
