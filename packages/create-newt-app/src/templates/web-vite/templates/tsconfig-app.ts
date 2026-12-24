export default {
  filename: "apps/web/tsconfig.app.json",
  template: `{
  "extends": "@<%= projectName %>/typescript-config/vite.json",
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "types": ["vite/client"],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"]
}`,
};
