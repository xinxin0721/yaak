import type { Folder, Workspace } from "@yaakapp-internal/models";

/** Model that can be traced up via folderId / workspaceId */
export type ChildModel = {
  folderId?: string | null;
  workspaceId?: string;
};

/**
 * Walk from `model` up through folderId → workspaceId and return the
 * ordered ancestor chain.  Closest parent first, workspace last.
 * The model itself is **not** included.
 */
export function getAncestorChain(
  allParents: (Folder | Workspace)[],
  model: ChildModel,
): (Folder | Workspace)[] {
  const parent = allParents.find((p) => {
    if (model.folderId) return p.id === model.folderId;
    return p.id === model.workspaceId;
  });

  if (parent == null) return [];
  if (parent.model === "workspace") return [parent];
  return [parent, ...getAncestorChain(allParents, parent)];
}
