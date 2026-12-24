export default {
  filename: "apps/web/package.json",
  template: `{
  "name": "web",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "typecheck": "tsc -b"
  },
  "dependencies": {
    "@<%= projectName %>/ui": "workspace:*",
    "@tanstack/react-form": "<%= versions["@tanstack/react-form"] %>",
    "@tanstack/react-query": "<%= versions["@tanstack/react-query"] %>",
    "better-auth": "<%= versions["better-auth"] %>",
    "react": "<%= versions.react %>",
    "react-dom": "<%= versions["react-dom"] %>",
    "react-router": "<%= versions["react-router"] %>"
  },
  "devDependencies": {
    "@<%= projectName %>/typescript-config": "workspace:*",
    "@tailwindcss/vite": "<%= versions["@tailwindcss/vite"] %>",
    "@types/node": "<%= versions["@types/node"] %>",
    "@types/react": "<%= versions["@types/react"] %>",
    "@types/react-dom": "<%= versions["@types/react-dom"] %>",
    "@vitejs/plugin-react": "<%= versions["@vitejs/plugin-react"] %>",
    "tailwindcss": "<%= versions.tailwindcss %>",
    "typescript": "<%= versions.typescript %>",
    "vite": "<%= versions.vite %>"
  }
}`,
};
