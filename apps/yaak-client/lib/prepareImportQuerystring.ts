import type { HttpUrlParameter } from "@yaakapp-internal/models";
import { generateId } from "./generateId";

export function prepareImportQuerystring(
  url: string,
): { url: string; urlParameters: HttpUrlParameter[] } | null {
  // Extract hash/fragment first so it doesn't pollute query parameters
  const hashIndex = url.indexOf("#");
  const hash = hashIndex === -1 ? "" : url.substring(hashIndex);
  const urlWithoutHash = hashIndex === -1 ? url : url.substring(0, hashIndex);

  const split = urlWithoutHash.split(/\?(.*)/s);
  const baseUrl = split[0] ?? "";
  const querystring = split[1] ?? "";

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

  return { url: baseUrl + hash, urlParameters };
}
