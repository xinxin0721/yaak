import type { Folder, HttpRequest, HttpRequestHeader, Workspace } from "@yaakapp-internal/models";
import { describe, expect, test } from "vite-plus/test";
import { getAncestorChain } from "./ancestry";

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

const now = new Date().toISOString();
const inheritOff = { enabled: false, value: false } as const;
const inheritIntOff = { enabled: false, value: 0 } as const;

function makeWorkspace(patch: Partial<Workspace> = {}): Workspace {
  return {
    model: "workspace",
    id: "ws1",
    createdAt: now,
    updatedAt: now,
    authentication: {},
    authenticationType: null,
    description: "",
    headers: [],
    name: "My Workspace",
    encryptionKeyChallenge: null,
    settingValidateCertificates: true,
    settingFollowRedirects: true,
    settingRequestTimeout: 30,
    settingDnsOverrides: [],
    settingSendCookies: true,
    settingStoreCookies: true,
    ...patch,
  };
}

function makeFolder(patch: Partial<Folder> = {}): Folder {
  return {
    model: "folder",
    id: "f1",
    createdAt: now,
    updatedAt: now,
    workspaceId: "ws1",
    folderId: null,
    authentication: {},
    authenticationType: null,
    description: "",
    headers: [],
    name: "Folder",
    sortPriority: 0,
    settingSendCookies: inheritOff,
    settingStoreCookies: inheritOff,
    settingValidateCertificates: inheritOff,
    settingFollowRedirects: inheritOff,
    settingRequestTimeout: inheritIntOff,
    ...patch,
  };
}

function makeRequest(patch: Partial<HttpRequest> = {}): HttpRequest {
  return {
    model: "http_request",
    id: "req1",
    createdAt: now,
    updatedAt: now,
    workspaceId: "ws1",
    folderId: null,
    authentication: {},
    authenticationType: null,
    body: {},
    bodyType: null,
    description: "",
    headers: [],
    method: "GET",
    name: "Request",
    sortPriority: 0,
    url: "",
    urlParameters: [],
    settingSendCookies: inheritOff,
    settingStoreCookies: inheritOff,
    settingValidateCertificates: inheritOff,
    settingFollowRedirects: inheritOff,
    settingRequestTimeout: inheritIntOff,
    ...patch,
  };
}

// ---------------------------------------------------------------------------
// Helper that mirrors the header-merge logic from useInheritedHeaders
// ---------------------------------------------------------------------------

function mergeHeaders(
  ancestors: (Folder | Workspace)[],
  defaultHeaders: HttpRequestHeader[],
): HttpRequestHeader[] {
  const all: HttpRequestHeader[] = [...defaultHeaders];
  for (let i = ancestors.length - 1; i >= 0; i--) {
    all.push(...ancestors[i]!.headers);
  }
  const byName = new Map<string, HttpRequestHeader>();
  for (const h of all) {
    byName.set(h.name.toLowerCase(), h);
  }
  return Array.from(byName.values());
}

// ---------------------------------------------------------------------------
// Helper that mirrors the auth-resolve logic from useInheritedAuthentication
// ---------------------------------------------------------------------------

function resolveAuth(
  model: HttpRequest | Folder | Workspace,
  ancestors: (Folder | Workspace)[],
): HttpRequest | Folder | Workspace | null {
  if (model.model === "workspace") {
    return model.authenticationType == null ? null : model;
  }
  if (model.authenticationType !== null) {
    return model;
  }
  for (const ancestor of ancestors) {
    if (ancestor.authenticationType != null) {
      return ancestor;
    }
  }
  return null;
}

// ===========================================================================
// Tests: getAncestorChain
// ===========================================================================

describe("getAncestorChain", () => {
  test("request directly in workspace", () => {
    const ws = makeWorkspace();
    const req = makeRequest({ workspaceId: ws.id, folderId: null });

    const chain = getAncestorChain([ws], req);

    expect(chain).toEqual([ws]);
  });

  test("request in a folder", () => {
    const ws = makeWorkspace();
    const folder = makeFolder({ id: "f1", workspaceId: ws.id });
    const req = makeRequest({ folderId: folder.id, workspaceId: ws.id });

    const chain = getAncestorChain([folder, ws], req);

    expect(chain).toEqual([folder, ws]);
  });

  test("request in nested folders", () => {
    const ws = makeWorkspace();
    const outer = makeFolder({ id: "f-outer", workspaceId: ws.id, folderId: null });
    const inner = makeFolder({ id: "f-inner", workspaceId: ws.id, folderId: "f-outer" });
    const req = makeRequest({ folderId: inner.id, workspaceId: ws.id });

    const chain = getAncestorChain([inner, outer, ws], req);

    expect(chain).toEqual([inner, outer, ws]);
  });

  test("folder directly in workspace", () => {
    const ws = makeWorkspace();
    const folder = makeFolder({ workspaceId: ws.id, folderId: null });

    const chain = getAncestorChain([folder, ws], folder);

    expect(chain).toEqual([ws]);
  });

  test("returns empty array when parent not found", () => {
    const req = makeRequest({ folderId: "missing", workspaceId: "missing" });

    const chain = getAncestorChain([], req);

    expect(chain).toEqual([]);
  });
});

// ===========================================================================
// Tests: header merging (uses getAncestorChain + merge logic)
// ===========================================================================

describe("inherited headers", () => {
  const defaultH: HttpRequestHeader[] = [{ name: "User-Agent", value: "Yaak" }];

  test("request in workspace inherits workspace headers", () => {
    const ws = makeWorkspace({ headers: [{ name: "X-Ws", value: "1" }] });
    const req = makeRequest({ workspaceId: ws.id, folderId: null });

    const ancestors = getAncestorChain([ws], req);
    const result = mergeHeaders(ancestors, defaultH);

    expect(result).toEqual([
      { name: "User-Agent", value: "Yaak" },
      { name: "X-Ws", value: "1" },
    ]);
  });

  test("folder header overrides same-name workspace header", () => {
    const ws = makeWorkspace({ headers: [{ name: "Authorization", value: "ws-token" }] });
    const folder = makeFolder({
      id: "f1",
      workspaceId: ws.id,
      headers: [{ name: "Authorization", value: "folder-token" }],
    });
    const req = makeRequest({ folderId: folder.id, workspaceId: ws.id });

    const ancestors = getAncestorChain([folder, ws], req);
    const result = mergeHeaders(ancestors, defaultH);

    expect(result.find((h) => h.name === "Authorization")?.value).toBe("folder-token");
  });

  test("inner folder header overrides outer folder same-name header", () => {
    const ws = makeWorkspace();
    const outer = makeFolder({
      id: "f-outer",
      workspaceId: ws.id,
      headers: [{ name: "X-Level", value: "outer" }],
    });
    const inner = makeFolder({
      id: "f-inner",
      workspaceId: ws.id,
      folderId: "f-outer",
      headers: [{ name: "X-Level", value: "inner" }],
    });
    const req = makeRequest({ folderId: inner.id, workspaceId: ws.id });

    const ancestors = getAncestorChain([inner, outer, ws], req);
    const result = mergeHeaders(ancestors, defaultH);

    expect(result.find((h) => h.name === "X-Level")?.value).toBe("inner");
  });

  test("default headers are included at the base", () => {
    const ws = makeWorkspace();
    const req = makeRequest({ workspaceId: ws.id, folderId: null });

    const ancestors = getAncestorChain([ws], req);
    const result = mergeHeaders(ancestors, defaultH);

    expect(result).toEqual([{ name: "User-Agent", value: "Yaak" }]);
  });
});

// ===========================================================================
// Tests: auth resolution (uses getAncestorChain + resolve logic)
// ===========================================================================

describe("inherited authentication", () => {
  test("request in workspace with no auth anywhere returns null", () => {
    const ws = makeWorkspace({ authenticationType: null });
    const req = makeRequest({ workspaceId: ws.id, folderId: null, authenticationType: null });

    const ancestors = getAncestorChain([ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBeNull();
  });

  test("request with its own auth returns itself", () => {
    const ws = makeWorkspace();
    const req = makeRequest({
      workspaceId: ws.id,
      folderId: null,
      authenticationType: "bearer",
      authentication: { token: "abc" },
    });

    const ancestors = getAncestorChain([ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBe(req);
  });

  test("request inherits auth from parent folder", () => {
    const ws = makeWorkspace({ authenticationType: null });
    const folder = makeFolder({
      id: "f1",
      workspaceId: ws.id,
      authenticationType: "basic",
      authentication: { username: "u", password: "p" },
    });
    const req = makeRequest({ folderId: folder.id, workspaceId: ws.id, authenticationType: null });

    const ancestors = getAncestorChain([folder, ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBe(folder);
  });

  test("request inherits auth from workspace when folder has no auth", () => {
    const ws = makeWorkspace({ authenticationType: "bearer", authentication: { token: "ws" } });
    const folder = makeFolder({ id: "f1", workspaceId: ws.id, authenticationType: null });
    const req = makeRequest({ folderId: folder.id, workspaceId: ws.id, authenticationType: null });

    const ancestors = getAncestorChain([folder, ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBe(ws);
  });

  test("inner folder auth overrides outer folder auth", () => {
    const ws = makeWorkspace();
    const outer = makeFolder({
      id: "f-outer",
      workspaceId: ws.id,
      authenticationType: "basic",
    });
    const inner = makeFolder({
      id: "f-inner",
      workspaceId: ws.id,
      folderId: "f-outer",
      authenticationType: "bearer",
    });
    const req = makeRequest({ folderId: inner.id, workspaceId: ws.id, authenticationType: null });

    const ancestors = getAncestorChain([inner, outer, ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBe(inner);
  });

  test("request directly in workspace inherits workspace auth", () => {
    const ws = makeWorkspace({ authenticationType: "bearer", authentication: { token: "t" } });
    const req = makeRequest({ workspaceId: ws.id, folderId: null, authenticationType: null });

    const ancestors = getAncestorChain([ws], req);
    const result = resolveAuth(req, ancestors);

    expect(result).toBe(ws);
  });
});
