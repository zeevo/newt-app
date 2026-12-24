export default {
  filename: "apps/web/eslint.config.js",
  template: `import { <%= frontend === 'vite' ? 'viteConfig' : 'nextJsConfig' %> } from "@<%= projectName %>/eslint-config/<%= frontend === 'vite' ? 'vite' : 'next-js' %>";

/** @type {import("eslint").Linter.Config[]} */
export default <%= frontend === 'vite' ? 'viteConfig' : 'nextJsConfig' %>;`,
};
