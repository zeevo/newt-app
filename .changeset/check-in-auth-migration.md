---
"create-newt-app": minor
---

Check the better-auth tables in as a Kysely migration instead of running `auth migrate`. `packages/db/src/migrations/0000_better_auth.ts` creates them, so `pnpm db:migrate` runs one migrator and the auth tables always exist before any app migration that references `user`. The auth package drops its `migrate` script and keeps `generate`: after changing the auth config, it writes the SQL your database is missing, which you port into a new migration.
