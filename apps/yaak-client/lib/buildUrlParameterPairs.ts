import type { Pair } from "../components/core/PairEditor";
import { generateId } from "./generateId";

export function buildUrlParameterPairs(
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
