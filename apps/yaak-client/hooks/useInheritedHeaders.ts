import type {
  Folder,
  GrpcRequest,
  HttpRequest,
  WebsocketRequest,
  Workspace,
} from "@yaakapp-internal/models";
import { useModelAncestors } from "./useModelAncestors";
import { getInheritedHeaders } from "../lib/inheritedModels";
import { defaultHeaders } from "../lib/defaultHeaders";

export type HeaderModel = HttpRequest | GrpcRequest | WebsocketRequest | Folder | Workspace;

export function useInheritedHeaders(baseModel: HeaderModel | null) {
  const ancestors = useModelAncestors(baseModel);
  return getInheritedHeaders(ancestors, baseModel, defaultHeaders);
}
