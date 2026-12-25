---
"create-newt-app": patch
---

Boot Nest when the Next.js server starts in di-only mode, instead of on the first request that uses it. A wiring mistake is now logged at startup.
