export default {
  filename: "packages/ui/package.json",
  template: `{
  "name": "@<%= projectName %>/ui",
  "version": "0.0.0",
  "private": true,
  "exports": {
    "./globals.css": "./src/globals.css",
<% if (frontend === 'next') { -%>
    "./postcss.config": "./postcss.config.mjs",
<% } -%>
    "./utils": "./src/utils.ts",
    "./*": "./src/*.tsx"
  },
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@<%= projectName %>/typescript-config": "workspace:*",
<% if (frontend === 'next') { -%>
    "@tailwindcss/postcss": "<%= versions["@tailwindcss/postcss"] %>",
<% } -%>
    "tailwindcss": "<%= versions.tailwindcss %>",
    "@types/node": "<%= versions["@types/node"] %>",
    "@types/react": "<%= versions["@types/react"] %>",
    "@types/react-dom": "<%= versions["@types/react-dom"] %>",
    "typescript": "<%= versions.typescript %>"
  },
  "peerDependencies": {
<% if (frontend === 'next') { -%>
    "next": ">=15.0.0",
<% } -%>
    "react": ">=19.0.0",
    "react-dom": ">=19.0.0"<% if (frontend === 'vite') { %>,
    "react-router": ">=8.0.0"<% } %>
  },
  "dependencies": {
    "clsx": "<%= versions.clsx %>",
    "tailwind-merge": "<%= versions["tailwind-merge"] %>"
  }
}`,
};
