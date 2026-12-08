import { readFileSync } from "node:fs";
import oxfmt from "@agntn/ox/oxfmt";
import oxlint from "@agntn/ox/oxlint";
import { defineConfig } from "vite-plus";

const [severity, options] = oxlint.rules["typescript/prefer-readonly-parameter-types"];

const { compilerOptions } = JSON.parse(
  readFileSync(new URL("tsconfig.json", import.meta.url), "utf8"),
) as { compilerOptions: { target?: string; verbatimModuleSyntax?: boolean } };

/**
 * Transform every test with the root tsconfig instead of the nearest one. docs/tsconfig.json only
 * references files Nuxt generates, so the docs helpers under test cannot load without docs/.nuxt.
 * Vite's OxcOptions type omits `tsconfig`, but the oxc plugin hands every key to rolldown unchanged.
 */
const transformOverride: object = {
  tsconfig: {
    compilerOptions: {
      target: compilerOptions.target,
      verbatimModuleSyntax: compilerOptions.verbatimModuleSyntax,
    },
  },
};

export default defineConfig({
  oxc: { ...transformOverride },
  fmt: {
    ...oxfmt,
    ignorePatterns: ["dist", "coverage", "docs"],
  },
  lint: {
    ...oxlint,
    rules: {
      ...oxlint.rules,
      /** The public API re-exports both foreign, mutable HDKey classes as is. */
      "typescript/prefer-readonly-parameter-types": [
        severity,
        {
          ...options,
          allow: [
            ...options.allow,
            { from: "package", name: "HDKey", package: "@scure/bip32" },
            { from: "package", name: "HDKey", package: "micro-key-producer" },
          ],
        },
      ],
    },
    ignorePatterns: ["dist", "coverage", "docs"],
  },
});
