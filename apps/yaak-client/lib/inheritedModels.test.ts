import { describe, expect, it } from "vite-plus/test";
import type { Folder, HttpRequestHeader, Workspace } from "@yaakapp-internal/models";
import { getInheritedHeaders, getInheritedAuthentication } from "./inheritedModels";

// ---------------------------------------------------------------------------
// Factory helpers — only the fields the pure functions touch are required.
// ---------------------------------------------------------------------------

function makeWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    model: "workspace",
    id: "ws_1",
    headers: [],
    authenticationType: null,
    ...overrides,
  } as Workspace;
}

function makeFolder(overrides: Partial<Folder> = {}): Folder {
  return {
    model: "folder",
    id: "folder_1",
    workspaceId: "ws_1",
    folderId: null,
    headers: [],
    authenticationType: null,
    ...overrides,
  } as Folder;
}

function makeRequest(overrides: {
  model?: string;
  folderId?: string | null;
  authenticationType?: string | null;
} = {}) {
  return {
    model: overrides.model ?? "http_request",
    id: "req_1",
    workspaceId: "ws_1",
    folderId: overrides.folderId ?? null,
    authenticationType: overrides.authenticationType ?? null,
  };
}

const DEFAULT_HEADERS: HttpRequestHeader[] = [
  { name: "User-Agent", value: "Yaak" },
  { name: "Accept", value: "*/*" },
];

// ===========================================================================
// getInheritedHeaders
// ===========================================================================

describe("getInheritedHeaders", () => {
  it("returns [] when baseModel is null", () => {
    expect(getInheritedHeaders([], null, DEFAULT_HEADERS)).toEqual([]);
  });

  it("returns only defaultHeaders when baseModel is a workspace", () => {
    const ws = makeWorkspace({ headers: [{ name: "X-Ws", value: "1" }] });
    const result = getInheritedHeaders([], ws, DEFAULT_HEADERS);
    // Legacy behaviour: workspace itself → defaults only (workspace headers
    // are consumed when the workspace appears as an ancestor of other models).
    expect(result).toEqual(DEFAULT_HEADERS);
  });

  // ---- request directly under workspace (no folder) ----

  it("merges defaultHeaders + workspace headers + request headers (no folder)", () => {
    const ws = makeWorkspace({
      headers: [{ name: "X-Workspace", value: "ws-val" }],
    });
    const req = makeRequest(); // folderId: null

    // ancestors for a request directly under workspace: [workspace]
    const ancestors = [ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "Accept", value: "*/*" },
      { name: "X-Workspace", value: "ws-val" },
    ]);
  });

  it("child headers override parent headers with the same name (no folder)", () => {
    const ws = makeWorkspace({
      headers: [{ name: "Accept", value: "application/xml" }],
    });
    const req = makeRequest();
    const ancestors = [ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    // "Accept" from workspace overrides "Accept" from defaultHeaders
    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "Accept", value: "application/xml" },
    ]);
  });

  // ---- request under a single folder ----

  it("merges headers along the chain: defaults → workspace → folder", () => {
    const ws = makeWorkspace({
      headers: [{ name: "X-Ws", value: "ws" }],
    });
    const folder = makeFolder({
      id: "f1",
      headers: [{ name: "X-Folder", value: "f1" }],
    });
    const req = makeRequest({ folderId: "f1" });

    // getModelAncestors returns [folder, workspace] (immediate parent first)
    const ancestors: (Folder | Workspace)[] = [folder, ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "Accept", value: "*/*" },
      { name: "X-Ws", value: "ws" },
      { name: "X-Folder", value: "f1" },
    ]);
  });

  it("folder headers override workspace headers with the same name", () => {
    const ws = makeWorkspace({
      headers: [
        { name: "Content-Type", value: "text/plain" },
        { name: "X-Ws", value: "ws" },
      ],
    });
    const folder = makeFolder({
      id: "f1",
      headers: [{ name: "Content-Type", value: "application/json" }],
    });
    const req = makeRequest({ folderId: "f1" });
    const ancestors: (Folder | Workspace)[] = [folder, ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "Accept", value: "*/*" },
      { name: "Content-Type", value: "application/json" }, // folder overrides workspace
      { name: "X-Ws", value: "ws" },
    ]);
  });

  // ---- request under nested folders ----

  it("merges headers across nested folders: defaults → workspace → outer → inner", () => {
    const ws = makeWorkspace({
      headers: [{ name: "X-Level", value: "workspace" }],
    });
    const outer = makeFolder({
      id: "outer",
      headers: [{ name: "X-Level", value: "outer" }],
    });
    const inner = makeFolder({
      id: "inner",
      folderId: "outer",
      headers: [{ name: "X-Level", value: "inner" }],
    });
    const req = makeRequest({ folderId: "inner" });

    // getModelAncestors: [inner, outer, workspace]
    const ancestors: (Folder | Workspace)[] = [inner, outer, ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    // "X-Level" should be "inner" — the deepest folder wins
    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "Accept", value: "*/*" },
      { name: "X-Level", value: "inner" },
    ]);
  });

  it("handles case-insensitive header dedup", () => {
    const ws = makeWorkspace({
      headers: [{ name: "content-type", value: "text/plain" }],
    });
    const folder = makeFolder({
      id: "f1",
      headers: [{ name: "Content-Type", value: "application/json" }],
    });
    const req = makeRequest({ folderId: "f1" });
    const ancestors: (Folder | Workspace)[] = [folder, ws];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);

    // "Content-Type" from folder overrides "content-type" from workspace
    const contentType = result.find(
      (h) => h.name.toLowerCase() === "content-type",
    );
    expect(contentType?.value).toBe("application/json");
  });

  it("returns [] when ancestor chain is broken (no matching parent)", () => {
    // Request has a folderId but the folder isn't in the ancestor chain
    // (shouldn't happen in practice, but we handle it gracefully)
    const req = makeRequest({ folderId: "nonexistent" });
    const ancestors: (Folder | Workspace)[] = [];

    const result = getInheritedHeaders(ancestors, req, DEFAULT_HEADERS);
    expect(result).toEqual([]);
  });
});

// ===========================================================================
// getInheritedAuthentication
// ===========================================================================

describe("getInheritedAuthentication", () => {
  it("returns null when baseModel is null", () => {
    expect(getInheritedAuthentication([], null)).toBeNull();
  });

  it("returns baseModel when it has authenticationType", () => {
    const req = makeRequest({ authenticationType: "basic" });
    const result = getInheritedAuthentication([], req);
    expect(result).toBe(req);
  });

  // ---- request directly under workspace (no folder) ----

  it("returns workspace auth when request has no auth (no folder)", () => {
    const ws = makeWorkspace({ authenticationType: "bearer" });
    const req = makeRequest(); // no auth
    const ancestors: (Folder | Workspace)[] = [ws];

    const result = getInheritedAuthentication(ancestors, req);
    expect(result).toBe(ws);
  });

  it("returns null when no one in the chain has auth", () => {
    const ws = makeWorkspace(); // no auth
    const req = makeRequest(); // no auth
    const ancestors: (Folder | Workspace)[] = [ws];

    const result = getInheritedAuthentication(ancestors, req);
    expect(result).toBeNull();
  });

  // ---- request under a single folder ----

  it("returns folder auth when folder has auth", () => {
    const ws = makeWorkspace({ authenticationType: "bearer" });
    const folder = makeFolder({
      id: "f1",
      authenticationType: "basic",
    });
    const req = makeRequest({ folderId: "f1" });
    const ancestors: (Folder | Workspace)[] = [folder, ws];

    const result = getInheritedAuthentication(ancestors, req);
    // Nearest wins: folder (basic) beats workspace (bearer)
    expect(result).toBe(folder);
  });

  it("falls back to workspace auth when folder has no auth", () => {
    const ws = makeWorkspace({ authenticationType: "bearer" });
    const folder = makeFolder({ id: "f1" }); // no auth
    const req = makeRequest({ folderId: "f1" });
    const ancestors: (Folder | Workspace)[] = [folder, ws];

    const result = getInheritedAuthentication(ancestors, req);
    expect(result).toBe(ws);
  });

  // ---- nested folders ----

  it("nearest ancestor with auth wins in nested folders", () => {
    const ws = makeWorkspace({ authenticationType: "oauth2" });
    const outer = makeFolder({
      id: "outer",
      authenticationType: "basic",
    });
    const inner = makeFolder({
      id: "inner",
      folderId: "outer",
      // no auth
    });
    const req = makeRequest({ folderId: "inner" });
    const ancestors: (Folder | Workspace)[] = [inner, outer, ws];

    const result = getInheritedAuthentication(ancestors, req);
    // inner has no auth → outer has "basic" → wins
    expect(result).toBe(outer);
  });

  it("returns inner folder auth when inner has auth", () => {
    const ws = makeWorkspace({ authenticationType: "oauth2" });
    const outer = makeFolder({
      id: "outer",
      authenticationType: "basic",
    });
    const inner = makeFolder({
      id: "inner",
      folderId: "outer",
      authenticationType: "bearer",
    });
    const req = makeRequest({ folderId: "inner" });
    const ancestors: (Folder | Workspace)[] = [inner, outer, ws];

    const result = getInheritedAuthentication(ancestors, req);
    // nearest wins
    expect(result).toBe(inner);
  });

  it("returns null when no one in nested chain has auth", () => {
    const ws = makeWorkspace();
    const outer = makeFolder({ id: "outer" });
    const inner = makeFolder({ id: "inner", folderId: "outer" });
    const req = makeRequest({ folderId: "inner" });
    const ancestors: (Folder | Workspace)[] = [inner, outer, ws];

    const result = getInheritedAuthentication(ancestors, req);
    expect(result).toBeNull();
  });
});
