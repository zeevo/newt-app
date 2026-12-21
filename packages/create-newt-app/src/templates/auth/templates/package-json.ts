export default {
  filename: "packages/auth/package.json",
  template: `{
  "name": "@<%= projectName %>/auth",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "generate": "dotenv -e ../../.env -v AUTH_CLI=1 -- auth generate --config src/index.ts"<% if (authPlugins.includes('admin')) { %>,
    "create-admin": "dotenv -e ../../.env -- auth create-admin --config src/index.ts"<% } %>
  },
  "dependencies": {
    "@<%= projectName %>/db": "workspace:*",
    "auth": "<%= versions.auth %>",
    "better-auth": "<%= versions["better-auth"] %>"
  },
  "devDependencies": {
    "@<%= projectName %>/typescript-config": "workspace:*",
    "dotenv-cli": "<%= versions["dotenv-cli"] %>",
    "typescript": "<%= versions.typescript %>"
  }
}`,
};
