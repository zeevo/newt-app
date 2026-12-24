import type { Selection } from "../../types";
export default {
  when: (s: Selection) => s.deployment !== "standalone",
  filename: "turbo.json",
  template: `{
  "$schema": "https://turborepo.dev/schema.json",
  "ui": "tui",
  "tasks": {
    "build": {
      "env": ["DATABASE_URL"],
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": [<% if (frontend === "next") { %>".next/**", "!.next/cache/**", <% } %>"dist/**"<% if (frontend === "next" && deployment === "spa") { %>, "out/**"<% } %>]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },<% if (linter !== "oxc") { %>
    "lint": {
      "dependsOn": ["^lint"],
      "env": ["NODE_ENV"]
    },
    "lint:fix": {
      "dependsOn": ["^lint:fix"],
      "env": ["NODE_ENV"]
    },<% } %>
    "test": {
      "dependsOn": ["^build"]
    },
    "test:e2e": {
      "dependsOn": ["^migrate"],
      "env": ["DATABASE_URL"],
      "cache": false
    },
    "dev": {
      "dependsOn": ["^migrate"],
      "env": ["DATABASE_URL"],
      "cache": false,
      "persistent": true
    },
    "migrate": {
      "dependsOn": ["^migrate"],
      "env": ["DATABASE_URL"],
      "cache": false
    },
    "generate": {
      "env": ["DATABASE_URL"],
      "cache": false
    }
  }
}`,
};
