import type {
  Folder,
  GrpcRequest,
  HttpRequest,
  HttpRequestHeader,
  WebsocketRequest,
  Workspace,
} from "@yaakapp-internal/models";
import { foldersAtom, workspacesAtom } from "@yaakapp-internal/models";
import { atom, useAtomValue } from "jotai";
import { getAncestorChain } from "../lib/ancestry";
import { defaultHeaders } from "../lib/defaultHeaders";

const ancestorsAtom = atom((get) => [...get(foldersAtom), ...get(workspacesAtom)]);

export type HeaderModel = HttpRequest | GrpcRequest | WebsocketRequest | Folder | Workspace;

export function useInheritedHeaders(baseModel: HeaderModel | null) {
  const parents = useAtomValue(ancestorsAtom);

  if (baseModel == null) return [];
  if (baseModel.model === "workspace") return defaultHeaders;

  const ancestors = getAncestorChain(parents, baseModel);

  // Collect headers from workspace (last) to closest parent (first)
  const allHeaders: HttpRequestHeader[] = [...defaultHeaders];
  for (let i = ancestors.length - 1; i >= 0; i--) {
    allHeaders.push(...ancestors[i]!.headers);
  }

  // Deduplicate by header name (case-insensitive), keeping the latest (most specific) value
  const headersByName = new Map<string, HttpRequestHeader>();
  for (const header of allHeaders) {
    headersByName.set(header.name.toLowerCase(), header);
  }

  return Array.from(headersByName.values());
}
