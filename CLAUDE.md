# CLAUDE.md

Project reference for Claude (and humans) working on this repo. Read this first before making changes.

---

## Project Overview

**LibraryApp** — a full-stack library management demo. Members borrow and return books from a fixed catalogue; the UI lets you browse books, register members, and track active/overdue/returned borrows.

- **Purpose:** demo / learning project, not production
- **Storage:** in-memory `Map`s on the server, seeded at startup from `server/src/data/seed.ts`. No database.
- **Auth:** **none** — every endpoint is open. See `SECURITY.md`.

---

## Tech Stack

| Layer | Tech | Notes |
|-------|------|-------|
| Client | React 18 + TypeScript + Vite 5 | CSS Modules, React Router v6, dark-mode via CSS custom properties |
| Server | Node + Express 4 + TypeScript | Helmet, CORS, rate limit, zod validation |
| Shared | Plain TypeScript types | Imported by both client and server via relative path |
| Monorepo | npm workspaces | Root `package.json` lists `shared`, `server`, `client` |

### Runtime dependencies

**Server (`server/package.json`):**
- `express` — HTTP framework
- `cors` — restricted to `http://localhost:5173`
- `helmet` — security headers (CORP overridden to `cross-origin`)
- `express-rate-limit` — 100 req / min / IP
- `zod` — runtime request-body validation
- `uuid` — id generation

**Client (`client/package.json`):**
- `react`, `react-dom` (v18)
- `react-router-dom` (v6)

**Dev tooling:** `ts-node`, `nodemon`, `typescript`, `vite`, `@vitejs/plugin-react`, plus `@types/*` packages.

---

## Directory Layout

```
./
├── CLAUDE.md                       (this file)
├── SECURITY.md                     (security posture + known no-auth limitation)
├── package.json                    (npm workspaces root)
├── tsconfig.base.json              (shared TS config)
├── .gitignore
│
├── shared/src/types.ts             (Book, Member, BorrowRecord, DTOs, BorrowWithDetails)
│
├── server/src/
│   ├── index.ts                    (process error handlers + app.listen)
│   ├── app.ts                      (helmet → rateLimit → cors → json → routes)
│   ├── data/seed.ts                (in-memory Maps + 10 books, 5 members, 8 borrows)
│   ├── middleware/errorHandler.ts  (AppError class + handler)
│   ├── validation/schemas.ts       (zod schemas + validate() middleware)
│   └── routes/
│       ├── books.ts                (GET/POST/PUT/DELETE /api/books)
│       ├── members.ts              (GET/POST /api/members)
│       └── borrows.ts              (GET/POST /api/borrows, PATCH /:id/return)
│
└── client/src/
    ├── main.tsx, App.tsx           (entry + React Router)
    ├── index.css                   (CSS variables for light/dark theme)
    ├── api/client.ts               (typed fetch wrappers: booksApi, membersApi, borrowsApi)
    ├── utils/safeColor.ts          (hex-only guard for inline style backgrounds)
    ├── context/ThemeContext.tsx    (light/dark toggle + localStorage persistence)
    ├── components/
    │   ├── layout/                 (Navbar, Layout)
    │   └── ui/                     (Badge, Modal, EmptyState)
    └── pages/
        ├── BooksPage.tsx           (grid + filters + Add Book modal)
        ├── BookDetailPage.tsx      (borrow / return / delete)
        ├── MembersPage.tsx         (member list + expandable borrow history)
        └── BorrowsPage.tsx         (Active / All History tabs)
```

---

## Features

### Catalogue
- Browse books in a card grid; filter by genre or "available only"
- Add a book via modal form (fields: title, author, ISBN, genre, year, total copies)
- Edit/delete from the book detail page (delete only allowed with no active borrows)
- Book cover is a solid color band rendered from `book.coverColor` (validated 6-digit hex)

### Members
- List all members with their active-borrow count
- Register a new member (name + email); email is trimmed + lowercased
- Click a row to expand and see that member's borrow history

### Borrows
- From book detail page: choose a member from a dropdown → "Borrow This Book"
- Server enforces: copies available, no duplicate active borrow by same member
- Due date is `borrowedAt + 14 days`; "overdue" computed dynamically per response
- Return via row button on book detail page or `/borrows` page
- Borrows page has Active / All History tabs; overdue rows highlighted red

### Theme
- Light/dark mode toggle in the navbar (sun/moon slider)
- Respects `prefers-color-scheme` on first visit, then persists to `localStorage`
- All colors flow through CSS custom properties on `:root` / `[data-theme="dark"]`

---

## API Surface

All under `/api`. Vite dev server proxies `/api → http://localhost:3001` so the client uses relative paths.

### Books `/api/books`
| Method | Path | Body | Notes |
|--------|------|------|-------|
| GET | `/` | — | `?genre=` and `?available=true` filters |
| GET | `/:id` | — | |
| POST | `/` | `CreateBookDto` | `.strict()` — rejects unknown keys |
| PUT | `/:id` | `Partial<CreateBookDto>` | strips server-managed fields (id, totalCopies, availableCopies) |
| DELETE | `/:id` | — | 409 if active borrows exist |
| GET | `/:id/borrows` | — | returns `BorrowWithDetails[]` |

### Members `/api/members`
| Method | Path | Body |
|--------|------|------|
| GET | `/` | — |
| GET | `/:id` | — |
| POST | `/` | `CreateMemberDto` (email trimmed + lowercased) |
| GET | `/:id/borrows` | — |

### Borrows `/api/borrows`
| Method | Path | Body |
|--------|------|------|
| GET | `/` | `?status=active\|returned\|overdue` |
| POST | `/` | `BorrowBookDto` `{ bookId, memberId }` |
| PATCH | `/:id/return` | — |

Error responses are JSON `{ error: string }`. Validation errors return only field names (no internal bounds disclosed); full zod details are logged server-side.

---

## Data Model (`shared/src/types.ts`)

```ts
Book          { id, title, author, isbn, genre, publishedYear,
                totalCopies, availableCopies, coverColor }
Member        { id, name, email, memberSince, activeBorrows }
BorrowRecord  { id, bookId, memberId, borrowedAt, dueDate,
                returnedAt | null, status: 'active'|'returned'|'overdue' }
BorrowWithDetails  extends BorrowRecord with embedded book + member
```

DTOs: `CreateBookDto`, `CreateMemberDto`, `BorrowBookDto`.

---

## Commands

Run from repo root:

| Command | Effect |
|---------|--------|
| `npm install` | Installs all workspaces |
| `npm run dev` | Runs server + client concurrently (`concurrently`) |
| `npm run build` | TS-compiles server then Vite-builds client |
| `npm run dev -w server` | Server only (nodemon, port 3001) |
| `npm run dev -w client` | Client only (vite, port 5173) |

---

## Security Posture

See `SECURITY.md` for full details. Headlines:

- **No authentication** — documented limitation, not fixed
- **helmet** with `crossOriginResourcePolicy: cross-origin` (to match CORS allowlist)
- **Rate limit** mounted BEFORE the body parser so floods are dropped cheaply
- **zod** strict mode on creates, strip mode on updates; routes never spread `req.body` into stored objects
- **Email** normalized on both sides of the dedupe check
- **ISBN** regex requires digit prefix and accepts `x`/`X` check digits
- **Generic 400** messages — internal constraint values are not disclosed to clients
- **uncaughtException** / **unhandledRejection** log then `process.exit(1)` (supervisor restarts)
- **Client:** `safeColor()` defends inline styles; `useRef` in-flight flags prevent rapid double-click duplicate requests

---

## Conventions & Patterns

- **Shared types via relative path:** routes import from `../../../shared/src/types`. No npm-link / build step needed for `shared`.
- **CSS Modules per page/component:** every `*.tsx` has a matching `*.module.css`; no global utility-class framework.
- **Theme tokens:** never hardcode hex colors in modules — use `var(--bg-surface)`, `var(--text-primary)`, etc. (defined in `client/src/index.css`).
- **Field whitelisting on writes:** even when a zod schema validates input, routes assemble the stored object field-by-field. Do not write `books.set(id, { ...book, ...req.body })`.
- **In-flight guards on mutations:** use `useRef` (synchronous), not `useState` (async). Pattern lives in `BookDetailPage.tsx` and `BorrowsPage.tsx`.
- **AppError + errorHandler:** route handlers throw `new AppError(status, message)`; the central error middleware translates it to JSON.

---

## Verification

A working version should pass these spot-checks (curl + UI):

```bash
# CRUD smoke
curl localhost:3001/api/books | jq length          # → 10 (seed)
curl localhost:3001/api/members | jq length         # → 5  (seed)
curl localhost:3001/api/borrows?status=active       # → 4 active

# Security spot-checks
curl -X POST localhost:3001/api/books -H 'Content-Type: application/json' \
  -d '{"id":"b1","title":"x","author":"x","isbn":"1234567890","genre":"Fiction","publishedYear":2024,"totalCopies":1}'
# → 400, error references field `id` only (no constraint values)

curl -I localhost:3001/api/books | grep -i cross-origin-resource-policy
# → cross-origin

# UI
# - Open http://localhost:5173, books grid loads
# - Toggle dark/light in navbar — page transitions, persists across reload
# - Borrow → Return cycle from /books/:id works; "5/8 available" updates immediately
# - /borrows shows David Brown's Dune as "Overdue" with red row highlight
```

---

## Things NOT in scope

- No authentication / authorization
- No database — restart wipes state back to seed
- No tests (unit / integration)
- No CI / deploy pipeline
- No production build hardening (compression, logging, metrics, etc.)
