import type {
  Folder,
  GrpcRequest,
  HttpRequest,
  WebsocketRequest,
  Workspace,
} from "@yaakapp-internal/models";
import { foldersAtom, workspacesAtom } from "@yaakapp-internal/models";
import { atom, useAtomValue } from "jotai";
import { getAncestorChain } from "../lib/ancestry";

const ancestorsAtom = atom((get) => [...get(foldersAtom), ...get(workspacesAtom)]);

export type AuthenticatedModel = HttpRequest | GrpcRequest | WebsocketRequest | Folder | Workspace;

export function useInheritedAuthentication(baseModel: AuthenticatedModel | null) {
  const parents = useAtomValue(ancestorsAtom);

  if (baseModel == null) return null;

  // Check the model itself first
  if (baseModel.model === "workspace") {
    return baseModel.authenticationType == null ? null : baseModel;
  }
  if (baseModel.authenticationType !== null) {
    return baseModel;
  }

  // Walk the ancestor chain to find the first model with auth set
  const ancestors = getAncestorChain(parents, baseModel);
  for (const ancestor of ancestors) {
    if (ancestor.authenticationType != null) {
      return ancestor;
    }
  }

  return null;
}
