import { describe, expect, test } from "vite-plus/test";
import type { Pair } from "../components/core/PairEditor";
import { buildUrlParameterPairs } from "./buildUrlParameterPairs";

describe("buildUrlParameterPairs", () => {
  test("preserves existing non-empty params when URL has no placeholders", () => {
    const params: Pair[] = [
      { name: "key", value: "val", enabled: true },
      { name: "foo", value: "bar", enabled: true },
    ];
    const result = buildUrlParameterPairs("https://example.com/api", params);

    expect(result.urlParameterPairs).toEqual([
      { name: "key", value: "val", enabled: true },
      { name: "foo", value: "bar", enabled: true },
    ]);
    expect(result.urlParametersKey).toBe("");
  });

  test("filters out empty params when URL has no placeholders", () => {
    const params: Pair[] = [
      { name: "", value: "", enabled: true },
      { name: "key", value: "val", enabled: true },
    ];
    const result = buildUrlParameterPairs("https://example.com/api", params);

    expect(result.urlParameterPairs).toHaveLength(1);
    expect(result.urlParameterPairs[0].name).toBe("key");
  });

  test("generates readOnly params for placeholders when no existing params", () => {
    const result = buildUrlParameterPairs("https://example.com/:id/posts/:postId", []);

    expect(result.urlParameterPairs).toHaveLength(2);

    const [first, second] = result.urlParameterPairs;
    expect(first.name).toBe(":id");
    expect(first.value).toBe("");
    expect(first.enabled).toBe(true);
    expect(first.readOnlyName).toBe(true);
    expect(first.id).toBeDefined();

    expect(second.name).toBe(":postId");
    expect(second.value).toBe("");
    expect(second.enabled).toBe(true);
    expect(second.readOnlyName).toBe(true);
    expect(second.id).toBeDefined();

    expect(result.urlParametersKey).toBe(":id,:postId");
  });

  test("marks existing matching params as readOnlyName", () => {
    const params: Pair[] = [
      { name: ":id", value: "42", enabled: true },
      { name: "extra", value: "keep", enabled: true },
    ];
    const result = buildUrlParameterPairs("https://example.com/users/:id", params);

    expect(result.urlParameterPairs).toHaveLength(2);

    const idParam = result.urlParameterPairs.find((p) => p.name === ":id");
    expect(idParam).toBeDefined();
    expect(idParam!.value).toBe("42");
    expect(idParam!.readOnlyName).toBe(true);

    const extraParam = result.urlParameterPairs.find((p) => p.name === "extra");
    expect(extraParam).toBeDefined();
    expect(extraParam!.readOnlyName).toBeUndefined();

    expect(result.urlParametersKey).toBe(":id");
  });

  test("adds new readOnly param for unmatched placeholder and keeps existing ones", () => {
    const params: Pair[] = [
      { name: ":id", value: "7", enabled: true },
      { name: "query", value: "test", enabled: true },
    ];
    const result = buildUrlParameterPairs("https://example.com/:id/comments/:commentId", params);

    expect(result.urlParameterPairs).toHaveLength(3);

    const idParam = result.urlParameterPairs.find((p) => p.name === ":id");
    expect(idParam!.readOnlyName).toBe(true);
    expect(idParam!.value).toBe("7");

    const commentParam = result.urlParameterPairs.find((p) => p.name === ":commentId");
    expect(commentParam).toBeDefined();
    expect(commentParam!.readOnlyName).toBe(true);
    expect(commentParam!.value).toBe("");

    const queryParam = result.urlParameterPairs.find((p) => p.name === "query");
    expect(queryParam).toBeDefined();
    expect(queryParam!.readOnlyName).toBeUndefined();

    expect(result.urlParametersKey).toBe(":id,:commentId");
  });

  test("generates unique ids for each new placeholder param", () => {
    const result = buildUrlParameterPairs("https://example.com/:a/:b/:c", []);
    const ids = result.urlParameterPairs.map((p) => p.id);
    expect(new Set(ids).size).toBe(3);
  });
});
