import type { CodegenConfig } from "@graphql-codegen/cli";

// Genera tipos a partir de las operaciones `graphql(...)` del código,
// contra el schema versionado (no hace peticiones de red).
const config: CodegenConfig = {
  schema: "src/graphql/anilist.schema.graphql",
  documents: ["src/**/*.{ts,tsx}", "!src/graphql/generated/**"],
  ignoreNoDocuments: true,
  generates: {
    "src/graphql/generated/": {
      preset: "client",
      config: {
        documentMode: "string",
        enumsAsTypes: true,
        useTypeImports: true,
        skipTypename: true,
      },
      presetConfig: {
        fragmentMasking: false,
      },
    },
  },
};

export default config;
