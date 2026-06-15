import type { Folder, HttpRequestHeader, Workspace } from "@yaakapp-internal/models";

type HeaderModel = { model: string };
type AuthModel = { authenticationType: string | null };

/**
 * Collect headers along the ancestor chain (workspace → folders → baseModel),
 * prepending defaultHeaders at the workspace level.
 * Child headers override parent headers with the same name (case-insensitive).
 *
 * @param ancestors — ordered [immediateParent, …, workspace] (from getModelAncestors)
 * @param baseModel — the model whose inherited headers we're resolving
 * @param defaultHeaders — global defaults (e.g. from the Tauri backend)
 */
export function getInheritedHeaders(
  ancestors: (Folder | Workspace)[],
  baseModel: HeaderModel | null,
  defaultHeaders: HttpRequestHeader[],
): HttpRequestHeader[] {
  if (baseModel == null) return [];

  // Workspace has no ancestors; return defaults only (matches legacy hook behaviour).
  if (baseModel.model === "workspace") return defaultHeaders;

  // Reverse to get root-to-leaf order: [workspace, …, immediateParent]
  const rootToLeaf = [...ancestors].reverse();

  const allHeaders: HttpRequestHeader[] = [];

  for (const ancestor of rootToLeaf) {
    // At workspace level, prepend global defaults
    if (ancestor.model === "workspace") {
      allHeaders.push(...defaultHeaders, ...ancestor.headers);
    } else {
      allHeaders.push(...ancestor.headers);
    }
  }

  // Deduplicate by header name (case-insensitive).
  // Later entries override earlier ones, so child overrides parent.
  const headersByName = new Map<string, HttpRequestHeader>();
  for (const header of allHeaders) {
    headersByName.set(header.name.toLowerCase(), header);
  }

  return Array.from(headersByName.values());
}

/**
 * Walk [baseModel, …ancestors] and return the first model whose
 * authenticationType is not null (nearest-wins inheritance).
 *
 * @param ancestors — ordered [immediateParent, …, workspace] (from getModelAncestors)
 * @param baseModel — the model whose inherited authentication we're resolving
 */
export function getInheritedAuthentication<T extends AuthModel>(
  ancestors: (Folder | Workspace)[],
  baseModel: T | null,
): T | Folder | Workspace | null {
  if (baseModel == null) return null;

  // Check baseModel first (nearest wins)
  if (baseModel.authenticationType !== null) return baseModel;

  // Walk ancestors (immediate parent first)
  for (const ancestor of ancestors) {
    if (ancestor.authenticationType !== null) return ancestor;
  }

  return null;
}
