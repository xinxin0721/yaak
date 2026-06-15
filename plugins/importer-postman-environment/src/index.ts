/* oxlint-disable no-base-to-string */
import type {
  Context,
  Environment,
  PartialImportResources,
  PluginDefinition,
  Workspace,
} from "@yaakapp/api";
import type { ImportPluginResponse } from "@yaakapp/api/lib/plugins/ImporterPlugin";
import {
  convertTemplateSyntax,
  createIdGenerator,
  deleteUndefinedAttrs,
  parseJSONToRecord,
  toArray,
  toRecord,
} from "@yaak/importer-postman-common";

type AtLeast<T, K extends keyof T> = Partial<T> & Pick<T, K>;

interface ExportResources {
  workspaces: AtLeast<Workspace, "name" | "id" | "model">[];
  environments: AtLeast<Environment, "name" | "id" | "model" | "workspaceId">[];
}

const generateId = createIdGenerator();

export const plugin: PluginDefinition = {
  importer: {
    name: "Postman Environment",
    description: "Import postman environment exports",
    onImport(_ctx: Context, args: { text: string }) {
      return convertPostmanEnvironment(args.text);
    },
  },
};

export function convertPostmanEnvironment(contents: string): ImportPluginResponse | undefined {
  const root = parseJSONToRecord(contents);
  if (root == null) return;

  // Validate that it looks like a Postman Environment export
  const values = toArray<{
    key?: string;
    value?: unknown;
    enabled?: boolean;
    description?: string;
    type?: string;
  }>(root.values);
  const scope = root._postman_variable_scope;
  const hasEnvMarkers = typeof scope === "string";

  if (values.length === 0 || (!hasEnvMarkers && typeof root.name !== "string")) {
    // Not a Postman environment file, skip
    return;
  }

  const exportResources: ExportResources = {
    workspaces: [],
    environments: [],
  };

  const envVariables = values
    .map((v) => ({
      enabled: v.enabled ?? true,
      name: String(v.key ?? ""),
      value: String(v.value),
      description: v.description ? String(v.description) : null,
    }))
    .filter((v) => v.name.length > 0);

  const environment: ExportResources["environments"][0] = {
    model: "environment",
    id: generateId("environment"),
    name: root.name ? String(root.name) : "Environment",
    workspaceId: "CURRENT_WORKSPACE",
    parentModel: "environment",
    parentId: null,
    variables: envVariables,
  };
  exportResources.environments.push(environment);

  const resources = deleteUndefinedAttrs(
    convertTemplateSyntax(exportResources),
  ) as PartialImportResources;

  return { resources };
}
