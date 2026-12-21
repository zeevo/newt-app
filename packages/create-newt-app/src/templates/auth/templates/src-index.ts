export default {
  filename: "packages/auth/src/index.ts",
  template: `import { betterAuth } from "better-auth";
<% if (authPlugins.length) { -%>
import { <%= authPlugins.join(", ") %> } from "better-auth/plugins";
<% } -%>
import { driver } from "@<%= projectName %>/db";

export const auth = betterAuth({
  database: driver,
  emailAndPassword: { enabled: true },
<% if (authPlugins.length) { -%>
  plugins: [<%= authPlugins.map((plugin) => plugin + "()").join(", ") %>],
<% } -%>
  trustedOrigins: [process.env.BETTER_AUTH_URL ?? "http://localhost:3000"],
  advanced: { database: { validateSchema: !process.env.AUTH_CLI } },
});

export type Auth = typeof auth;`,
};
