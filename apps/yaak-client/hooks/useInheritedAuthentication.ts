import type {
  Folder,
  GrpcRequest,
  HttpRequest,
  WebsocketRequest,
  Workspace,
} from "@yaakapp-internal/models";
import { useModelAncestors } from "./useModelAncestors";
import { getInheritedAuthentication } from "../lib/inheritedModels";

export type AuthenticatedModel = HttpRequest | GrpcRequest | WebsocketRequest | Folder | Workspace;

export function useInheritedAuthentication(baseModel: AuthenticatedModel | null) {
  const ancestors = useModelAncestors(baseModel);
  return getInheritedAuthentication(ancestors, baseModel);
}
