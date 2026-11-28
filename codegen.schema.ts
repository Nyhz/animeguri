import type { CodegenConfig } from "@graphql-codegen/cli";

// Descarga el schema público de AniList a un fichero versionado.
// Se ejecuta a mano (`pnpm schema:pull`) cuando queramos actualizarlo.
const config: CodegenConfig = {
  schema: "https://graphql.anilist.co",
  generates: {
    "src/graphql/anilist.schema.graphql": {
      plugins: ["schema-ast"],
    },
  },
};

export default config;
