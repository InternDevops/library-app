# Security Notes

## Threat Model

This is a **demo application**. It has been hardened against common abuse vectors but is **not production-ready** without further work.

## Known Limitations

### No Authentication
Every endpoint under `/api/*` is open to any caller that can reach the server. There is no login, session, or token verification. Anyone with network access to the API can:

- Read all books, members, and borrow records
- Create, edit, or delete any book
- Register members under any email
- Borrow or return books on behalf of any member

**Do not deploy this app on a public network without first adding an authentication layer** (e.g., JWT-based sessions plus an auth middleware on all mutating routes). For local-only demo use, the rate limit and CORS restrictions provide adequate protection.

## What Is Hardened

The following protections are in place:

- **Security headers** — `helmet` sets X-Frame-Options, X-Content-Type-Options, CSP, Referrer-Policy, etc.
- **CORS** — Restricted to the Vite dev origin (`http://localhost:5173`).
- **Body size cap** — Requests are limited to 16 KB.
- **Rate limiting** — 100 requests/minute/IP via `express-rate-limit`.
- **Runtime input validation** — All request bodies are parsed through `zod` schemas with `.strict()` mode, rejecting unknown keys and enforcing type, length, and value-range checks.
- **No mass assignment** — Routes never spread `req.body` into stored objects; every field is whitelisted explicitly.
- **Email normalization** — Member emails are trimmed and lowercased before uniqueness checks and storage.
- **Strict `coverColor`** — Server only accepts 6-digit hex; client also validates before injecting into inline `style`, blocking CSS-based data exfiltration.
- **Client in-flight guards** — Borrow and Return buttons disable themselves while a request is pending, preventing duplicate submissions from double-clicks.
- **Process-level error handlers** — `uncaughtException` and `unhandledRejection` are logged so a single async error doesn't silently crash the server.
