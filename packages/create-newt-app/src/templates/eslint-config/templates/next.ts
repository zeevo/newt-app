export default {
  filename: "packages/eslint-config/next.js",
  template: `import js from "@eslint/js";
import { globalIgnores } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";
import pluginReactHooks from "eslint-plugin-react-hooks";
import pluginReact from "eslint-plugin-react";
import globals from "globals";
<% if (frontend === 'next') { -%>
import pluginNext from "@next/eslint-plugin-next";
<% } -%>
import { config as baseConfig } from "./base.js";<% if (shadcn) { %>
import { plugin as shadcn } from "@shadcn/lint";<% } %>

/**
 * A custom ESLint configuration for <%= frontend === 'vite' ? 'apps that use Vite' : 'libraries that use Next.js' %>.
 *
 * @type {import("eslint").Linter.Config[]}
 * */
export const <%= frontend === 'vite' ? 'viteConfig' : 'nextJsConfig' %> = [
  ...baseConfig,
  js.configs.recommended,
  eslintConfigPrettier,
  ...tseslint.configs.recommended,
<% if (frontend === 'vite') { -%>
  globalIgnores(["dist/**"]),
<% } else { -%>
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
<% } -%>
  {
    ...pluginReact.configs.flat.recommended,
    languageOptions: {
      ...pluginReact.configs.flat.recommended.languageOptions,
      globals: {
<% if (frontend === 'vite') { -%>
        ...globals.browser,
<% } else { -%>
        ...globals.serviceworker,
        ...globals.node,
<% } -%>
      },
    },
  },
<% if (frontend === 'next') { -%>
  {
    plugins: {
      "@next/next": pluginNext,
    },
    rules: {
      ...pluginNext.configs.recommended.rules,
      ...pluginNext.configs["core-web-vitals"].rules,
    },
  },
<% } -%>
  {
    plugins: {
      "react-hooks": pluginReactHooks,
    },
    settings: { react: { version: "detect" } },
    rules: {
      ...pluginReactHooks.configs.recommended.rules,
      // React scope no longer necessary with new JSX transform.
      "react/react-in-jsx-scope": "off",
    },
  },<% if (shadcn) { %>
  {
    plugins: { shadcn },
    rules: {
      "shadcn/no-restyle": ["error", { allow: ["layout"] }],
      "shadcn/no-raw-colors": "error",
      "shadcn/no-arbitrary-values": ["error", { allow: ["layout"] }],
      "shadcn/require-static-classes": "error",
    },
  },<% } %>
];`,
};
