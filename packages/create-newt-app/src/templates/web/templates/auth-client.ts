export default {
  filename: "apps/web/lib/auth-client.ts",
  template: `<% if (authPlugins.length) { -%>
import { <%= authPlugins.map((plugin) => plugin + "Client").join(", ") %> } from "better-auth/client/plugins";
<% } -%>
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient(<% if (authPlugins.length) { %>{
  plugins: [<%= authPlugins.map((plugin) => plugin + "Client()").join(", ") %>],
}<% } %>);`,
};
