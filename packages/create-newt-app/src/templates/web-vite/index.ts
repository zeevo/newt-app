import type { Module } from "../types";
import packageJson from "./templates/package-json";
import viteConfig from "./templates/vite-config";
import tsconfig from "./templates/tsconfig";
import tsconfigApp from "./templates/tsconfig-app";
import tsconfigNode from "./templates/tsconfig-node";
import typescriptConfig from "./templates/typescript-config";
import indexHtml from "./templates/index-html";
import main from "./templates/main";
import fontsCss from "./templates/fonts-css";

export const webVite: Module = {
  templates: [
    packageJson,
    viteConfig,
    tsconfig,
    tsconfigApp,
    tsconfigNode,
    typescriptConfig,
    indexHtml,
    main,
    fontsCss,
  ],
};

// Files only Next.js reads. webVite emits its own version of the ones Vite
// also needs.
const NEXT_ONLY = new Set([
  "apps/web/package.json",
  "apps/web/tsconfig.json",
  "apps/web/.gitignore",
  "apps/web/next.config.js",
  "apps/web/postcss.config.mjs",
  "apps/web/app/layout.tsx",
  "packages/ui/postcss.config.mjs",
  "packages/typescript-config/nextjs.json",
]);

// Files both frontends share, at the paths Vite expects them.
const VITE_PATHS = new Map([
  ["apps/web/app/page.tsx", "apps/web/src/routes/home.tsx"],
  ["apps/web/app/auth-form.tsx", "apps/web/src/auth-form.tsx"],
  ["apps/web/app/todo-list.tsx", "apps/web/src/todo-list.tsx"],
  ["apps/web/app/providers.tsx", "apps/web/src/providers.tsx"],
  ["apps/web/lib/auth-client.ts", "apps/web/src/lib/auth-client.ts"],
  ["apps/web/app/fonts/GeistVF.woff", "apps/web/src/fonts/GeistVF.woff"],
  ["apps/web/app/fonts/GeistMonoVF.woff", "apps/web/src/fonts/GeistMonoVF.woff"],
  ["apps/web/app/manifest.json", "apps/web/public/manifest.json"],
  ["apps/web/app/favicon.ico", "apps/web/public/favicon.ico"],
  ["apps/web/app/icon0.svg", "apps/web/public/icon0.svg"],
  ["apps/web/app/icon1.png", "apps/web/public/icon1.png"],
  ["apps/web/app/apple-icon.png", "apps/web/public/apple-icon.png"],
  ["packages/eslint-config/next.js", "packages/eslint-config/vite.js"],
]);

const relocate = <T extends { filename: string }>(files: T[]): T[] =>
  files
    .filter((file) => !NEXT_ONLY.has(file.filename))
    .map((file) => ({ ...file, filename: VITE_PATHS.get(file.filename) ?? file.filename }));

export const toVite = (mod: Module): Module => ({
  ...mod,
  templates: relocate(mod.templates),
  staticFiles: mod.staticFiles && relocate(mod.staticFiles),
});
