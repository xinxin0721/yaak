import { describe, expect, test } from "vite-plus/test";
import { mergeUrlPlaceholderParams } from "./urlPlaceholderParams";

describe("mergeUrlPlaceholderParams", () => {
  test("preserves existing non-empty params", () => {
    const params = [
      { name: "foo", value: "bar", enabled: true },
      { name: "baz", value: "qux", enabled: true },
    ];
    const { urlParameterPairs } = mergeUrlPlaceholderParams("https://example.com/path", params);
    expect(urlParameterPairs).toEqual([
      { name: "foo", value: "bar", enabled: true },
      { name: "baz", value: "qux", enabled: true },
    ]);
  });

  test("filters out empty params (no name and no value)", () => {
    const params = [
      { name: "keep", value: "v", enabled: true },
      { name: "", value: "", enabled: true },
    ];
    const { urlParameterPairs } = mergeUrlPlaceholderParams("https://example.com", params);
    expect(urlParameterPairs).toEqual([{ name: "keep", value: "v", enabled: true }]);
  });

  test("adds readOnlyName entries for new placeholders", () => {
    const { urlParameterPairs } = mergeUrlPlaceholderParams(
      "https://example.com/:userId/:postId",
      [],
    );
    expect(urlParameterPairs).toHaveLength(2);
    expect(urlParameterPairs[0]).toMatchObject({
      name: ":userId",
      value: "",
      enabled: true,
      readOnlyName: true,
    });
    expect(urlParameterPairs[1]).toMatchObject({
      name: ":postId",
      value: "",
      enabled: true,
      readOnlyName: true,
    });
    // Each new placeholder gets a generated id
    expect(urlParameterPairs[0]!.id).toBeTruthy();
    expect(urlParameterPairs[1]!.id).toBeTruthy();
  });

  test("marks existing params as readOnlyName when they match a placeholder", () => {
    const params = [{ name: ":id", value: "123", enabled: true }];
    const { urlParameterPairs } = mergeUrlPlaceholderParams("https://example.com/:id", params);
    expect(urlParameterPairs).toEqual([
      { name: ":id", value: "123", enabled: true, readOnlyName: true },
    ]);
  });

  test("urlParametersKey reflects placeholder name order", () => {
    const { urlParametersKey } = mergeUrlPlaceholderParams("https://example.com/:a/:b/:c", []);
    expect(urlParametersKey).toBe(":a,:b,:c");
  });

  test("urlParametersKey is empty when no placeholders exist", () => {
    const { urlParametersKey } = mergeUrlPlaceholderParams("https://example.com/plain", []);
    expect(urlParametersKey).toBe("");
  });

  test("combines existing params with new placeholders", () => {
    const params = [
      { name: ":id", value: "42", enabled: true },
      { name: "extra", value: "yes", enabled: true },
    ];
    const { urlParameterPairs, urlParametersKey } = mergeUrlPlaceholderParams(
      "https://example.com/:id/:slug",
      params,
    );
    expect(urlParameterPairs).toHaveLength(3);
    // Existing matching param gets readOnlyName
    expect(urlParameterPairs[0]).toEqual({
      name: ":id",
      value: "42",
      enabled: true,
      readOnlyName: true,
    });
    // Non-placeholder param preserved
    expect(urlParameterPairs[1]).toEqual({ name: "extra", value: "yes", enabled: true });
    // New placeholder added
    expect(urlParameterPairs[2]).toMatchObject({
      name: ":slug",
      value: "",
      enabled: true,
      readOnlyName: true,
    });
    expect(urlParametersKey).toBe(":id,:slug");
  });
});
