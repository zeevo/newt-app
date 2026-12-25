import type { Module } from "../types";
import { versions } from "../versions";
import oxlintConfig from "./templates/oxlint-config";

const root = "";

const antiSlop: Module = {
  templates: [oxlintConfig],
  packages: [
    {
      package: "@cloudflare/oxlint-config",
      module: root,
      version: versions["@cloudflare/oxlint-config"],
      dev: true,
    },
    {
      package: "@zeevo/anti-slop",
      module: root,
      version: versions["@zeevo/anti-slop"],
      dev: true,
    },
    // oxlint shells out to tsrs for the preset's type-aware rules
    { package: "tsrs", module: root, version: versions.tsrs, dev: true },
  ],
};

export default antiSlop;
