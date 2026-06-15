import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { convertPostmanEnvironment } from "../src";

describe("importer-postman-environment", () => {
  const p = path.join(__dirname, "fixtures");
  const fixtures = fs.readdirSync(p);

  for (const fixture of fixtures) {
    if (fixture.includes(".output")) {
      continue;
    }

    test(`Imports ${fixture}`, () => {
      const contents = fs.readFileSync(path.join(p, fixture), "utf-8");
      const expected = fs.readFileSync(path.join(p, fixture.replace(".input", ".output")), "utf-8");
      const result = convertPostmanEnvironment(contents);
      expect(result).toEqual(JSON.parse(expected));
    });
  }

  test("converts variable values correctly for edge cases", () => {
    const input = JSON.stringify({
      name: "Edge Cases",
      _postman_variable_scope: "environment",
      values: [
        { key: "missing_value", enabled: true },
        { key: "null_value", value: null, enabled: true },
        { key: "false_value", value: false, enabled: true },
        { key: "zero_value", value: 0, enabled: true },
        { key: "empty_string", value: "", enabled: true },
        { key: "normal", value: "hello", enabled: true },
      ],
    });
    const result = convertPostmanEnvironment(input);
    const vars = result!.resources.environments![0]!.variables as {
      name: string;
      value: string;
      enabled: boolean;
      description: string | null;
    }[];

    expect(vars).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "missing_value", value: "" }),
        expect.objectContaining({ name: "null_value", value: "" }),
        expect.objectContaining({ name: "false_value", value: "false" }),
        expect.objectContaining({ name: "zero_value", value: "0" }),
        expect.objectContaining({ name: "empty_string", value: "" }),
        expect.objectContaining({ name: "normal", value: "hello" }),
      ]),
    );
  });
});
