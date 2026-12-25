---
"create-newt-app": minor
---

`--extras anti-slop` now installs `@cloudflare/oxlint-config` plus `@zeevo/anti-slop`, which holds the anti-slop rules Cloudflare does not cover, instead of vendoring the whole plugin. The scaffold gets an `oxlint.config.mts` with type-aware rules, and the generated code passes them.
