---
"create-newt-app": minor
---

Add `--auth-plugins` for Better Auth's Organization and Admin plugins. `--auth-plugins organization,admin` (or the matching prompt) registers each plugin on the server and the client, and adds its tables and columns to the checked-in `0000_better_auth.ts` migration.
