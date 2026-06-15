import type { HttpUrlParameter } from "@yaakapp-internal/models";
import { generateId } from "./generateId";

export function prepareImportQuerystring(
  url: string,
): { url: string; urlParameters: HttpUrlParameter[] } | null {
  const split = url.split(/\?(.*)/s);
  const baseUrl = split[0] ?? "";
  const afterQuestion = split[1] ?? "";

  // Separate fragment from querystring so "#debug" doesn't leak into param values
  const hashIndex = afterQuestion.indexOf("#");
  const querystring = hashIndex >= 0 ? afterQuestion.slice(0, hashIndex) : afterQuestion;
  const fragment = hashIndex >= 0 ? afterQuestion.slice(hashIndex) : "";

  // No querystring in url
  if (!querystring) {
    return null;
  }

  const parsedParams = Array.from(new URLSearchParams(querystring).entries());
  const urlParameters: HttpUrlParameter[] = parsedParams.map(([name, value]) => ({
    name,
    value,
    enabled: true,
    id: generateId(),
  }));

  return { url: baseUrl + fragment, urlParameters };
}
