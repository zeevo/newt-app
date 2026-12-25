---
"create-newt-app": patch
---

Boot one Nest app per process in di-only mode, and report boot errors.

- pages and route handlers could each boot their own Nest app, because Next.js bundles `lib/nest.ts` separately for them; the app now lives on `globalThis`
- `inject()` takes a name from the api package's `services` map (`inject('todos')`) instead of a class, since each bundle has its own copy of the classes
- a Nest boot error used to exit the Next.js server without logging anything; it now fails the request and logs the cause
