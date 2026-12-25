export default {
  filename: "packages/ui/tsconfig.json",
  template: `{
  "extends": "@<%= projectName %>/typescript-config/react-library.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "types": ["node"],
    "strictNullChecks": true,
    "paths": {
      "@<%= projectName %>/ui/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}`,
};
