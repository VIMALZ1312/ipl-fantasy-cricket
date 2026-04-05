# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL (via `pg` pool — ipl_store JSONB key-value table for all fantasy data)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `artifacts/fantasy-cricket` (`@workspace/fantasy-cricket`)

Dream11-style IPL Fantasy Cricket 2026 app for a private friend group. Single-file React + Vite app (`src/FantasyCricket.jsx`).

- **Auth**: Username/password login via `bcryptjs`. Sessions via `express-session` + `connect-pg-simple` (sessions stored in `ipl_sessions` PostgreSQL table). Boot calls `/api/auth/me`; unauthenticated → shows login screen; authenticated → shows full app.
- **Storage**: All data server-side via the API server. `localStorage` is cache-only. `ST` object wraps all API calls. Team data auto-saves via debounced useEffect (800ms).
- **Key API routes**: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET|POST /api/user/team/:matchId`, `GET|POST /api/user/prefs`.
- **PostgreSQL tables**: `ipl_store` (key/data/updated_at), `ipl_users` (username/password_hash/created_at), `ipl_sessions` (sid/sess/expire). Key patterns: `league:{code}`, `team:{username}:{matchId}`, `prefs:{username}`, `season:{leagueCode}`, `archivelist:{ownerName}`, `score:{matchId}`.
- **Tabs**: Team(0), League(1), Standings(2), Season(3). Tap Season tab 5× to unlock Diagnostics. Match tab removed.
- **CricAPI integration**: `CRICAPI_KEY` env secret. `cricScore` endpoint for IPL matches. Server-side cache: 2min for matches, 5min for scorecards.
- **My Leagues quick-switch**: Season tab shows signed-in user bar with Sign Out button. League tab fetches `GET /api/leagues/all` for a server-side list of all leagues (cross-device, not localStorage-bound). Falls back to scanning localStorage `ipl_lg_*` keys if server returns empty. Switch button restores `myOwnerName` by matching the current teamName or username against league team entries.
- **`myOwnerName` boot fix**: At boot, if no league entry matches the auth username, the boot code falls back to matching by `prefs.teamName` / localStorage `ipl_teamName`. This handles pre-auth users whose `ownerName` was their team name (e.g. "Dragonshire") rather than their login username.
- **`GET /api/leagues/all`**: Returns slim summary of all leagues in `ipl_store` (`league:*` keys). Shape: `{code, name, matchTitle, matchId, teams:[{ownerName,teamName,points}], createdAt}`.

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
