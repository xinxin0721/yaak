import { describe, expect, test } from "vite-plus/test";
import { prepareImportQuerystring } from "./prepareImportQuerystring";

describe("prepareImportQuerystring", () => {
  test("preserves hash fragment in base URL and excludes it from params", () => {
    const result = prepareImportQuerystring("https://api.example.com/users?limit=10#debug");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://api.example.com/users#debug");
    expect(result!.urlParameters).toHaveLength(1);
    expect(result!.urlParameters[0]!.name).toBe("limit");
    expect(result!.urlParameters[0]!.value).toBe("10");
    expect(result!.urlParameters[0]!.enabled).toBe(true);
  });

  test("returns null for URL with no query string", () => {
    expect(prepareImportQuerystring("https://example.com/users")).toBeNull();
  });

  test("returns null for URL with only hash and no query string", () => {
    expect(prepareImportQuerystring("https://example.com/users#section")).toBeNull();
  });

  test("preserves duplicate parameters in original order", () => {
    const result = prepareImportQuerystring("https://example.com/search?a=1&b=2&a=3");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com/search");
    expect(result!.urlParameters).toHaveLength(3);
    expect(result!.urlParameters.map((p) => `${p.name}=${p.value}`)).toEqual([
      "a=1",
      "b=2",
      "a=3",
    ]);
  });

  test("handles URL with query string and no hash", () => {
    const result = prepareImportQuerystring("https://example.com/path?foo=bar&baz=qux");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com/path");
    expect(result!.urlParameters).toHaveLength(2);
    expect(result!.urlParameters[0]!.name).toBe("foo");
    expect(result!.urlParameters[0]!.value).toBe("bar");
    expect(result!.urlParameters[1]!.name).toBe("baz");
    expect(result!.urlParameters[1]!.value).toBe("qux");
  });

  test("handles hash containing query-like characters without misinterpreting them", () => {
    // The ? after # is part of the fragment, not a query string delimiter
    const result = prepareImportQuerystring("https://example.com#section?fake=param");
    expect(result).toBeNull();
  });

  test("preserves empty hash fragment", () => {
    const result = prepareImportQuerystring("https://example.com/path?key=val#");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com/path#");
    expect(result!.urlParameters).toHaveLength(1);
    expect(result!.urlParameters[0]!.name).toBe("key");
    expect(result!.urlParameters[0]!.value).toBe("val");
  });

  test("returns parameters with generated ids", () => {
    const result = prepareImportQuerystring("https://example.com?a=1");
    expect(result).not.toBeNull();
    expect(result!.urlParameters[0]!.id).toBeDefined();
    expect(typeof result!.urlParameters[0]!.id).toBe("string");
  });
});
