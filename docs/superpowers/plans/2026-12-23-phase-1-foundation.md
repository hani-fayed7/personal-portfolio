# Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A runnable local project: Next.js app, MariaDB + Mailpit in Docker, database schema and migrations, admin login with Better Auth, CV content loaded as starting data, a first Playwright suite, and CI on GitHub Actions.

**Architecture:** Next.js 16 App Router (`src/`), Drizzle ORM over `mysql2` against MariaDB 11.8. Content tables share one shape: typed data stored as JSON text in a `draft` column and a nullable `published` column, validated by Zod schemas. Better Auth (email + password, admin plugin, database rate limiting) guards `/admin`, with a server-side `requireAdmin()` on every admin page and action.

**Tech Stack:** Node 24, Next.js 16.5, React 19, TypeScript 5.9 (Next 16 documents TS 5 only), Tailwind 4, Drizzle ORM 0.45 + drizzle-kit 0.31, mysql2, Better Auth 1.7 (+ `@better-auth/drizzle-adapter`), Zod 4, Nodemailer, Playwright 1.66, `@axe-core/playwright`, tsx.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md` (plus the original brief).

## Global Constraints

- Node `24.x` (`.nvmrc` = `24`, `engines.node` = `>=24 <25`). npm only.
- MariaDB `11.8` image locally and in CI. Drizzle dialect `mysql`.
- Every setting that differs between local and live comes from environment variables: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SITE_URL`, `UPLOADS_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, `MAIL_FROM`, `TEST_RESULTS_SECRET`, `SEED_ASSETS_DIR`. `.env.example` lists them with empty values. No `.env*` file except `.env.example` is committed.
- Never commit the CV PDF or photos. They are read from `SEED_ASSETS_DIR` by the seed script.
- Admin email: `info@hanifayed.me`. Public sign-up disabled.
- Site copy: plain English, no "results-driven" or "passionate". Contact email on the site is `info@hanifayed.me`.
- Tests: Page Object Model under `tests/pages`, data in `tests/data/*.json`, browsers Chromium, Firefox, WebKit.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Signed-out request to any `/admin/*` page or admin server action** → redirect to `/admin/login` (pages) or a 401/redirect with no data (actions). Pinned in Task 5 (`admin-access.spec.ts`).
2. **Public sign-up attempt** (`POST /api/auth/sign-up/email`) → rejected, no user created. Pinned in Task 5.
3. **Repeated wrong passwords** → after 5 attempts in 60 s from one IP, the 6th returns 429 and the form shows "Too many attempts". Pinned in Task 5.
4. **Seed run twice** → no duplicate content; without `--force` it refuses to overwrite existing content. Pinned in Task 6.
5. **Missing or invalid environment variable** → the app and scripts fail fast with a message naming the variable, not a vague database error. Pinned in Task 2.

---

### Task 1: Scaffold the Next.js app

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.nvmrc`, `.gitignore`, `.gitattributes`
- Modify: `README.md`

- [ ] Run `create-next-app@16.5.3` (TypeScript, Tailwind, ESLint, App Router, `src/`, alias `@/*`, npm) in a temporary folder and move its files into the repo (the repo is not empty).
- [ ] Pin `typescript@5.9.3`, set `engines`, add `.nvmrc` (`24`), `.gitattributes` (`* text=auto eol=lf`).
- [ ] `next.config.ts`: `output: 'standalone'`, `cacheComponents: true`.
- [ ] `.gitignore` adds `/uploads`, `/playwright-report`, `/test-results`, `/blob-report`, `.env*` with `!.env.example`.
- [ ] Fonts: `Space_Grotesk` and `Space_Mono` (weights 400, 700) from `next/font/google` as `--font-sans` / `--font-mono`; Tailwind 4 `@theme inline` maps them. Colour tokens from the spec (light + dark) as CSS variables in `globals.css`.
- [ ] Placeholder home page: "Hani Fayed", "QA Engineer" (replaced in Phase 2).
- [ ] Verify: `npm run build` succeeds; `npm run lint` clean.
- [ ] Commit: "Scaffold Next.js app".

### Task 2: Environment, Docker and database connection

**Files:**
- Create: `docker-compose.yml`, `docker/mariadb/init/01-test-db.sql`, `.env.example`, `src/lib/env.ts`, `src/db/client.ts`, `src/app/api/health/route.ts`, `scripts/dev-all.mjs`

**Interfaces:**
- Produces: `env` (typed, validated object) from `src/lib/env.ts`; `db` (Drizzle instance) and `pool` from `src/db/client.ts`; `GET /api/health` → `200 {"status":"ok","database":"ok"}` or `503 {"status":"error","database":"unreachable"}`.

- [ ] `docker-compose.yml`: `mariadb:11.8` on host port `3307` with volume `mariadb-data`, init script creating `portfolio_test` and granting the app user on `portfolio` and `portfolio_test` only; `axllent/mailpit` on `1025` (SMTP) and `8025` (UI).
- [ ] `src/lib/env.ts`: Zod schema over `process.env`; on failure throw `Error("Invalid environment: <VAR> <issue>")`, listing every bad variable. Server-only (`import 'server-only'` is not used so scripts can import it).
- [ ] `src/db/client.ts`: `mysql2/promise` pool from `env.DATABASE_URL`, `drizzle(pool, { schema, mode: 'default' })`.
- [ ] `/api/health`: runs `SELECT 1`, never cached (`await connection()`), returns the JSON above.
- [ ] `npm run dev:all` = `docker compose up -d --wait`, then `drizzle-kit migrate`, then `next dev`.
- [ ] Verify: `docker compose up -d --wait` healthy; `curl localhost:3000/api/health` → `{"status":"ok","database":"ok"}`; with `DATABASE_URL` unset, `npm run dev` fails with `Invalid environment: DATABASE_URL`.
- [ ] Commit: "Add Docker services, env validation and health check".

### Task 3: Schema and migrations

**Files:**
- Create: `drizzle.config.ts`, `src/db/schema/content.ts`, `src/db/schema/auth.ts`, `src/db/schema/index.ts`, `src/db/columns.ts`, `src/content/schemas.ts`, `drizzle/` (generated)

**Interfaces:**
- Produces:
  - `jsonText<T>()` custom column in `src/db/columns.ts` (LONGTEXT, `JSON.stringify` / `JSON.parse`; MariaDB returns JSON as text).
  - Content tables, each `{ id: varchar(36) uuid, position: int, draft: jsonText<T>, published: jsonText<T> | null, createdAt, updatedAt, publishedAt: datetime | null }`: `experiences`, `projects` (+ unique `slug`), `skills`, `certifications`, `education`, `languages`.
  - `siteSettings`: one row, `id = 'site'`, same draft/published shape with `SiteSettings` data (home intro, about text, email, LinkedIn, GitHub URLs, CV media id).
  - `media`: `{ id, kind: 'image' | 'cv', fileName, mimeType, sizeBytes, altText, storageKey, createdAt }`.
  - `contactMessages`: `{ id, name, email, message, readAt, createdAt, ipHash }`.
  - `contactRateLimits`: `{ key (pk), count, windowStart }`.
  - `testRuns` and `testChecks` (filled in Phase 5; created now so the schema is complete).
  - Better Auth tables generated by `npx auth@latest generate --adapter drizzle --dialect mysql` into `src/db/schema/auth.ts` (user with admin-plugin `role`, session, account, verification, rateLimit).
  - Zod schemas and types in `src/content/schemas.ts`: `ExperienceData`, `ProjectData`, `SkillData` (incl. `experienceIds: string[]`, `projectIds: string[]`, `group`), `CertificationData`, `EducationData`, `LanguageData`, `SiteSettingsData`.
- [ ] Generate the first migration with `drizzle-kit generate`; apply with `drizzle-kit migrate`.
- [ ] Verify: `npm run db:migrate` on an empty DB creates every table; running it again is a no-op.
- [ ] Commit: "Add database schema and first migration".

### Task 4: Auth (Better Auth) and email

**Files:**
- Create: `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/mail.ts`, `src/lib/admin-guard.ts`, `src/app/api/auth/[...all]/route.ts`, `src/proxy.ts`, `src/app/admin/(auth)/login/page.tsx`, `src/app/admin/(auth)/forgot-password/page.tsx`, `src/app/admin/(auth)/reset-password/page.tsx`, `src/app/admin/(dashboard)/layout.tsx`, `src/app/admin/(dashboard)/page.tsx`, `scripts/create-admin.ts`

**Interfaces:**
- Produces: `auth` (server), `authClient` (browser); `requireAdmin(): Promise<{ user, session }>` (redirects to `/admin/login` when not signed in or not `role === 'admin'`; used by every admin page, layout and server action); `sendMail({ to, subject, text, html })`.
- [ ] `auth.ts`: `drizzleAdapter(db, { provider: 'mysql', schema })`; `emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, sendResetPassword, revokeSessionsOnPasswordReset: true }`; `rateLimit: { enabled: true, storage: 'database', customRules: { '/sign-in/email': { window: 60, max: 5 }, '/request-password-reset': { window: 300, max: 3 } } }`; `plugins: [admin(), nextCookies()]` (nextCookies last).
- [ ] `proxy.ts`: cookie-presence redirect for `/admin/:path*` except `/admin/login`, `/admin/forgot-password`, `/admin/reset-password` (a fast path only; `requireAdmin()` is the real check).
- [ ] Login page: email + password, errors "Email or password is incorrect." and "Too many attempts. Try again in a minute." (429). Dashboard placeholder: "Signed in as info@hanifayed.me" and a Sign out button.
- [ ] `npm run admin:create`: prompts for a password (hidden input) or reads `ADMIN_PASSWORD` for CI; creates `info@hanifayed.me` with `role: 'admin'` via `auth.api.createUser`; refuses if the user exists.
- [ ] Verify by hand: create admin, sign in, see dashboard; reset-password email appears in Mailpit.
- [ ] Commit: "Add admin login with Better Auth".

### Task 5: Playwright suite (first tests)

**Files:**
- Create: `playwright.config.ts`, `tests/global-setup.ts`, `tests/fixtures.ts`, `tests/pages/LoginPage.ts`, `tests/pages/AdminDashboardPage.ts`, `tests/data/admin.json`, `tests/specs/health.spec.ts`, `tests/specs/admin-login.spec.ts`, `tests/specs/admin-access.spec.ts`, `tests/specs/accessibility.spec.ts`, `.env.test.example`

**Interfaces:**
- Consumes: `/api/health`, login page labels ("Email", "Password", "Sign in"), `npm run db:migrate`, `npm run db:seed`, `npm run admin:create`.
- [ ] Config: projects `chromium`, `firefox`, `webkit`; `webServer` builds and starts the app on port `3100` against `portfolio_test`; `retries: 0` locally, `1` in CI; HTML report.
- [ ] `global-setup.ts`: reset the test database, migrate, seed, create the admin with `ADMIN_PASSWORD` from `.env.test`.
- [ ] Tests (written before Task 4's pages are finished; they fail first):
  - `health.spec.ts`: `GET /api/health` → 200, `database: "ok"`.
  - `admin-login.spec.ts`: valid login shows "Signed in as info@hanifayed.me"; wrong password shows "Email or password is incorrect."; 6th wrong attempt from one IP shows "Too many attempts" (unique `X-Forwarded-For` per test so browsers don't share a bucket).
  - `admin-access.spec.ts`: signed out, `/admin` redirects to `/admin/login`; `POST /api/auth/sign-up/email` is rejected and the email cannot sign in.
  - `accessibility.spec.ts`: axe finds no WCAG 2.2 A/AA violations on `/` and `/admin/login`.
- [ ] Verify: `npm run test:e2e` passes on all three browsers.
- [ ] Commit: "Add first Playwright suite".

### Task 6: Seed from the CV

**Files:**
- Create: `src/db/seed/cv-content.ts`, `src/db/seed/index.ts`, `src/lib/uploads.ts`

**Interfaces:**
- Produces: `saveUpload({ bytes, fileName, mimeType, kind, altText }): Promise<Media>` and `uploadPath(storageKey)` in `src/lib/uploads.ts` (writes under `UPLOADS_DIR`, random storage key, never the original name on disk).
- [ ] `cv-content.ts`: every job, project, skill (with links to jobs and projects), certification, education entry and language from the CV, word for word except: no phone number, contact email `info@hanifayed.me`, intro as in the spec, the Careers Portal company unnamed, links from the brief. Seeded as both draft and published.
- [ ] `npm run db:seed`: refuses when content exists unless `--force` (then replaces content tables only, never users, messages or test runs). Copies `portrait.jpg`, `robot-outdoor.jpg`, `robot-studio.jpg`, `Hani-Fayed-CV.pdf` from `SEED_ASSETS_DIR` when the folder is set; otherwise skips media with a warning (CI has no CV).
- [ ] Test: `tests/specs/seed.spec.ts` (runs in the `chromium` project only): running the seed again without `--force` exits non-zero with "Content already exists"; content counts are unchanged (5 experiences, 3 projects).
- [ ] Commit: "Load CV content as starting data".

### Task 7: CI and README

**Files:**
- Create: `.github/workflows/e2e.yml`, `README.md` (rewrite)

- [ ] Workflow on `pull_request`, `push` to `main`, `workflow_dispatch`: Ubuntu runner, `mariadb:11.8` service, Mailpit service, Node 24, `npm ci`, Playwright browsers with deps, `npm run test:e2e`, upload the HTML report as an artifact (14 days). Secrets: none needed for Phase 1 (test-only values are generated in the job).
- [ ] README: prerequisites, first-time setup, the four commands, environment variables table, running tests, creating the admin, where uploads live. Deploy section marked "Phase 6".
- [ ] Ask Hani for the `workflow` scope (`gh auth refresh -s workflow`) before pushing.
- [ ] Push branch, open PR "Phase 1: Foundation", confirm CI passes.
