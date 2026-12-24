// The shadcn CLI resolves the @ alias from this file, not from the references.
export default {
  filename: "apps/web/tsconfig.json",
  template: `{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }],
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}`,
};
