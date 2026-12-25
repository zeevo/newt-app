// .mts because the scaffold's root package.json is not ESM, and node warns when
// it has to guess. Two rules are off because their autofix breaks the app:
// type-only imports erase the classes Nest injects by, and Turbopack leaves
// import.meta.dirname undefined in babel.config.js. `cause` is the one name
// no-unknown-parameters accepts for a caught `unknown`.
export default {
  filename: "oxlint.config.mts",
  template: `import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: cloudflare.ignorePatterns,
  options: { typeCheck: false },
  jsPlugins: [
    { name: "anti-slop", specifier: "@zeevo/anti-slop" },<% if (shadcn) { %>
    "@shadcn/lint",<% } %>
  ],
  rules: {
    "anti-slop/no-module-mocking": "error",
    "anti-slop/no-runtime-typeof": "error",
    "anti-slop/no-shape-in-symbol-names": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "error",
    "quality/no-known-value-widening": "error",
    "quality/no-object-parameters": "error",
    "unicorn/catch-error-name": ["error", { ignore: ["^cause$"] }],<% if (shadcn) { %>
    "shadcn/no-restyle": ["error", { allow: ["layout"] }],
    "shadcn/no-raw-colors": "error",
    "shadcn/no-arbitrary-values": ["error", { allow: ["layout"] }],
    "shadcn/require-static-classes": "error",<% } else if (stylex) { %>
    "import/no-namespace": ["error", { ignore: ["@stylexjs/stylex"] }],<% } %>
  },
  overrides: [
    {
      files: ["apps/api/**"],
      rules: { "typescript/consistent-type-imports": "off" },
    },
    {
      files: ["packages/db/src/migrations/**"],
      rules: { "typescript/no-explicit-any": "off" },
    },<% if (shadcn) { %>
    {
      files: ["packages/ui/src/**"],
      rules: {
        curly: "off",
        eqeqeq: "off",
        "object-shorthand": "off",
        "import/consistent-type-specifier-style": "off",
        "import/no-namespace": "off",
        "react/button-has-type": "off",
        "react/set-state-in-effect": "off",
        "typescript/array-type": "off",
        "typescript/no-import-type-side-effects": "off",
        "typescript/no-unnecessary-type-assertion": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-type-assertion": "off",
        "unicorn/prefer-string-replace-all": "off",
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/no-unknown-parameters": "off",
        "anti-slop/require-safety-comment-for-type-assertion": "off",
        "quality/no-known-value-widening": "off",
      },
    },
    {
      files: ["packages/ui/src/components/**", "packages/ui/src/lib/highlighter.tsx"],
      rules: {
        "shadcn/no-restyle": "off",
        "shadcn/no-arbitrary-values": "off",
        "shadcn/require-static-classes": "off",
      },
    },<% } else { %>
    {
      files: ["packages/ui/src/button.tsx"],
      rules: { "react/button-has-type": "off" },
    },<% } %><% if (stylex) { %>
    {
      files: ["apps/web/babel.config.js"],
      rules: { "unicorn/prefer-import-meta-properties": "off" },
    },<% } %>
  ],
});
`,
};
