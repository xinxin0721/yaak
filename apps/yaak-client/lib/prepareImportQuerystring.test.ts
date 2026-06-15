import { describe, expect, test } from "vite-plus/test";
import { prepareImportQuerystring } from "./prepareImportQuerystring";

describe("prepareImportQuerystring", () => {
  test("returns null for URL without query string", () => {
    expect(prepareImportQuerystring("https://example.com/path")).toBeNull();
  });

  test("returns null for URL with only a fragment and no query", () => {
    expect(prepareImportQuerystring("https://example.com/path#frag")).toBeNull();
  });

  test("preserves hash in base URL and excludes it from params", () => {
    const result = prepareImportQuerystring("https://api.example.com/users?limit=10#debug");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://api.example.com/users#debug");
    expect(result!.urlParameters).toHaveLength(1);
    expect(result!.urlParameters[0]!.name).toBe("limit");
    expect(result!.urlParameters[0]!.value).toBe("10");
  });

  test("preserves duplicate params in original order", () => {
    const result = prepareImportQuerystring("https://example.com?a=1&b=2&a=3");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com");
    expect(result!.urlParameters).toHaveLength(3);
    expect(result!.urlParameters[0]!.name).toBe("a");
    expect(result!.urlParameters[0]!.value).toBe("1");
    expect(result!.urlParameters[1]!.name).toBe("b");
    expect(result!.urlParameters[1]!.value).toBe("2");
    expect(result!.urlParameters[2]!.name).toBe("a");
    expect(result!.urlParameters[2]!.value).toBe("3");
  });

  test("handles hash with duplicate params", () => {
    const result = prepareImportQuerystring("https://example.com?x=1&x=2#section");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com#section");
    expect(result!.urlParameters).toHaveLength(2);
    expect(result!.urlParameters[0]!.name).toBe("x");
    expect(result!.urlParameters[0]!.value).toBe("1");
    expect(result!.urlParameters[1]!.name).toBe("x");
    expect(result!.urlParameters[1]!.value).toBe("2");
  });

  test("returns null for URL with ? and fragment but no actual query", () => {
    expect(prepareImportQuerystring("https://example.com?#frag")).toBeNull();
  });
});
