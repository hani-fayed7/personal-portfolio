# Code walkthrough

A guided tour for an agent (or developer) new to this repository. Read it once, top to bottom, before changing anything. `HANDOVER.md` says where the project stands, `CLAUDE.md` is the short reference, `plan.md` holds the roadmap and the brand standards, and `docs/redesign-brief.md` covers the redesign (phase 5c), which will replace much of section 8. This file explains how the pieces fit together and why they are built the way they are.

---

## 1. What this is

A portfolio site for Hani Fayed, a QA engineer, with:

- **A public site:** a home page as a 3D scroll journey, one page per project, a contact page.
- **A private dashboard at `/admin`:** Hani edits every piece of content there, without code.
- **Its own Playwright suite.** The site shows no test results: that was built in phase 5 and removed.

Everything runs locally first, in Docker, then on Hostinger's Node.js hosting (Phase 6). The stack:

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components) |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4 |
| Database | MariaDB 11.8, through Drizzle ORM |
| Login | Better Auth |
| Drag and drop | dnd-kit |
| Tests | Playwright and Vitest |

> **Next.js 16 differs from older versions.** Before using any Next API, read the matching page in `node_modules/next/dist/docs/` (see `AGENTS.md`).

---

## 2. Getting it running

```bash
npm install
npm run setup        # creates .env.local and .env.test with random local secrets (never committed)
npm run dev:all      # Docker (MariaDB :3307, Mailpit :8025), migrations, next dev on :3000
npm run db:seed      # CV content + files from SEED_ASSETS_DIR (../portfolio-assets)
npm run admin:create # the one admin account, info@hanifayed.me
```

Tests: `npm run test:unit` (Vitest) and `npm run test:e2e` (Playwright: it builds and starts its own production server on :3100 against the `portfolio_test` database).

---

## 3. A map of the source

```
src/
  app/
    (site)/            the new design (home only, for now)
    fly/               the previous design: home, projects/[slug], contact; header/footer layout; 404, error
    admin/
      (auth)/          login, forgot-password, reset-password (public)
      (dashboard)/     everything behind the login: overview, [type] lists and editors,
                       site (Home and About), files, messages
      preview/         route: turns on Draft Mode for the admin
      media/[id]/      route: any uploaded file, admin only
    api/auth/[...all]/ Better Auth's endpoints
    api/health/        database health check (never cached)
    media/[id]/        route: published files only
    cv/                route: the current CV as Hani-Fayed-CV.pdf
    exit-preview/      route: turns Draft Mode off
    sitemap.ts, robots.ts, layout.tsx (fonts, theme script)
  admin/               dashboard logic: registry, actions, queries, form reading, status
  components/
    journey/           home page: the text of the stops, the 3D world, the still version
    contact/, project/ the contact form; the SauceDemo squares
    admin/             dashboard pieces (forms, sortable lists, upload drop zone, dialogs)
    site/              header, footer, magnifier cursor, page wipe, theme switch, preview bar, profile links
    icons/             tool logos (brand-marks.ts) and line icons
    ui/styles.ts       the one set of button, field and message styles
  content/             Zod schemas, public loaders, contact rules, media id rules
  db/                  Drizzle client, schema (content + generated auth), seed (CV content)
  lib/                 env check, auth, admin guard, mail, uploads, file-type check, rate limits
  proxy.ts             Next 16 "middleware"
  instrumentation.ts   checks settings at startup
scripts/               setup, dev-all, migrate, create-admin, reset-test-db, test-server, start-standalone
tests/                 see section 9
docs/superpowers/      design (specs/) and per-phase plans (plans/)
```

---

## 4. The content model (read this first)

Every piece of editable content lives in a table with the same shape (`src/db/schema/content.ts`):

| Column | Meaning |
|---|---|
| `id` | UUID |
| `position` | order in its list |
| `draft` | JSON: what the dashboard edits |
| `published` | JSON, or null: what visitors see |
| `published_at`, `created_at`, `updated_at` | timestamps |

- **Tables:** `experiences`, `projects` (also has a `slug` column), `skills`, `certifications`, `education`, `languages`, and the single-row `site_settings` (id `"site"`: name, role, intro, About text, links, CV and portrait).
- **Saving** writes `draft`. **Publishing** copies `draft` into `published`. **Unpublishing** sets `published` to null.
- **Status:** `itemStatus(draft, published)` in `src/admin/status.ts` gives *Draft only*, *Published* or *Unpublished changes*, comparing the two copies with sorted keys.
- **JSON storage:** stored as LONGTEXT through a custom `jsonText()` column (`src/db/columns.ts`), because MariaDB hands JSON back as plain text.
- **Data shapes** are Zod schemas in `src/content/schemas.ts` (`ExperienceData`, `ProjectData`, `SkillData`, `CertificationData`, `EducationData`, `LanguageData`, `SiteSettingsData`). The same schemas validate dashboard forms, so their messages are written for Hani ("Fill in this field.").
- **Other tables:** `media` (uploaded files), `contact_messages`, `contact_rate_limits`, and Better Auth's `user`, `session`, `account`, `verification` and `rate_limit`.
- **Auth schema:** `src/db/schema/auth.ts` is generated by `npx auth@1.7.31 generate --adapter drizzle --dialect mysql`. Regenerate it; don't edit it by hand.

---

## 5. How a visitor's page is built

```
request → proxy.ts → page (Server Component) → loaders in src/content/public.ts → MariaDB
                                                     ("use cache", tag "content")
```

1. **`src/proxy.ts`** runs first:
   - **`/projects/<slug>`:** it checks the slug against a list of published slugs, kept in memory for 60 seconds (`src/lib/project-slugs.ts`, stored on `globalThis` so every bundle shares it). An unknown slug is rewritten to the 404 page.
     - This is needed because under Cache Components the page starts streaming with status 200 before `notFound()` can run.
     - The check is skipped while Draft Mode is on (cookie `__prerender_bypass`), so draft-only projects open in preview.
   - **`/admin/...`:** it only checks that a session cookie exists. The real check comes later (section 6).
2. **Pages are Server Components.** They call loaders such as `getSite()`, `getExperiences()`, `getProjects()` and `getProjectBySlug()`.
3. **Every loader** starts with `"use cache"`, `cacheLife("max")` and `cacheTag(CONTENT_TAG)`. Pages are prerendered at build time and served from the cache until content is published again, which also keeps them up if the database blips.
   - **Build-time database:** the build reads the database to prerender pages. That's why `scripts/test-server.mjs` seeds the test database before building, and the live build will need the database too.
4. **`visible()`** in `public.ts` returns published copies, or every draft when `draftMode().isEnabled`. Draft Mode is only turned on by `/admin/preview`, which checks the admin session. While it's on, Next recomputes cached functions on every request, and `PreviewBar` shows "Previewing drafts" with an Exit link.
5. **Files:**
   - `/media/[id]` serves a file only if published content uses it (`publishedMediaIds()` in `src/content/media-ids.ts`: portrait, CV, project images, skill logos, certificate images)
   - `/cv` streams the current CV
   - `/admin/media/[id]` serves anything, to the admin only, for dashboard thumbnails of drafts
6. **Project pages** render their content inside `<Suspense>`. Projects published after the build aren't in `generateStaticParams`, so their `params` are request-time data, and Cache Components requires a Suspense boundary for that.

---

## 6. The dashboard

**Guarding**
- `src/app/admin/(dashboard)/layout.tsx` wraps everything in Suspense and calls `requireAdmin()` (`src/lib/admin-guard.ts`), which reads the session through Better Auth and redirects non-admins to `/admin/login`.
- Every page and every server action calls `requireAdmin()` again. The proxy check is only a shortcut.

**The registry**
- `src/admin/registry.ts` describes each list-type content: its table, schema, form fields (text, textarea, url, month, lines, links, select, checkbox, skill-links), list title and public path.
- The generic pages are built from it:
  - `[type]/page.tsx`: the list, with drag and drop. Skills are shown in their three groups.
  - `[type]/new/page.tsx`: add.
  - `[type]/[id]/page.tsx`: edit, plus status, Publish the saved draft, Unpublish, Preview and Delete. For projects it adds Images, for skills Your own logo, for certifications Certificate image.
- To add a field to a type, change its Zod schema, add it to the registry, and the form follows. Optional values: an empty `url` or `text` becomes `undefined`, and an empty `month` becomes `null`.

**Actions**
- `src/admin/actions.ts`: `saveItem` (draft, or publish when `intent=publish`), `publishItem`, `unpublishItem`, `reorderItems` (whole list), `reorderSome` (a subset, such as one skill group, which swaps their positions), `deleteItem` (also strips a deleted job or project from skills' links).
- `src/admin/file-actions.ts`: Home and About save and publish, portrait, CV upload and remove (live at once), library images, project images (add, attach from library, reorder, remove), skill logos, certificate images, deleting unused images.
- `src/admin/message-actions.ts`: mark read or unread, delete.
- **After any change visitors could see,** call `publicContentChanged()` (`src/admin/content-changed.ts`), which refreshes the cache and the list of project addresses. `updateTag` only works in Server Actions. `refresh()` re-renders the current dashboard page.

**Forms**
- `src/components/admin/ItemForm.tsx` uses `useActionState`.
- React clears a form after it is submitted, so on a failed save the action returns what was typed (`values`) and the form shows it again.
- `src/admin/form-data.ts` (`readItemForm` / `readForm`) turns `FormData` into data and validates it.

**Drag and drop**
- `src/components/admin/SortableList.tsx` (dnd-kit) handles mouse, touch and keyboard (Space, arrows, Space), with spoken announcements.
- It keeps only the order locally. Item contents always come from the server, and the order resets only when items are added or removed. This means a refresh that arrives mid-drag can't cancel it.

**Uploads**
- `src/lib/file-type.ts` identifies files by their first bytes (JPEG, PNG, WebP, PDF), with a 5 MB limit.
- `src/lib/uploads.ts` saves them under `UPLOADS_DIR` with random names and records them in `media`.
- The Server Action body limit is raised to 6 MB in `next.config.ts`.

**Deleting** always goes through `ConfirmDelete`, an in-page `<dialog>`, never `window.confirm`.

---

## 7. Login, contact form, settings

- **Better Auth** (`src/lib/auth.ts`):
  - Drizzle adapter on MySQL. Email and password with `disableSignUp`; this also blocks the server-side `signUpEmail`, so `scripts/create-admin.ts` uses the admin plugin's `auth.api.createUser` with no session.
  - Logins are limited in the database (5 a minute per IP on sign-in).
  - Password reset emails go through `src/lib/mail.ts` (Nodemailer; Mailpit locally).
  - **To do in Phase 6:** set trusted proxy settings on Hostinger.
- **Contact form:**
  - `src/app/fly/(pages)/contact/actions.ts` validates with `ContactInput` (`src/content/contact.ts`), shared with the browser.
  - A filled hidden `website` field means a bot: it shows success and saves nothing.
  - Each visitor can send 5 messages an hour (`src/lib/contact-rate-limit.ts`; the IP is stored hashed).
  - The form works without JavaScript.
- **Settings:** `src/lib/env.ts` validates all environment variables with Zod, and `src/instrumentation.ts` calls it at startup, so a bad setting stops the server and is named. `.env.example` lists every variable.

---

## 8. Look and feel

- **Now changing:** phase 5c replaces the look and keeps the colours (`docs/redesign-brief.md`).
- **Today:** Space Grotesk and Space Mono, one blue accent, green, amber and red only for statuses and errors, light by default. The full guidelines are in `plan.md`, section 6. The home page journey is explained in `CLAUDE.md`.
- **Colour tokens** are CSS variables in `src/app/globals.css`, with `[data-theme="dark"]` overrides, mapped to Tailwind (`bg-paper`, `text-ink`, `text-muted`, `border-grid`, `text-accent`, `text-pass`, `text-warn`, `text-fail`).
- **Theme switch:** a tiny inline script in `src/app/layout.tsx` applies a remembered dark theme before paint. `ThemeToggle` switches it, on the site and in the dashboard.
- **Buttons and fields** use `src/components/ui/styles.ts` (`button.primary`, `button.secondary`, `button.danger`, `button.dangerSolid`, `field.input`, …). Don't write one-off button classes. Mixing two colour sets on one element once made "Yes, delete" unreadable.
- **Header** (`SiteHeader`): hides while scrolling down and returns on scroll up. It stays while it has focus or the phone menu is open.

---

## 9. Tests

- **Unit tests** (`tests/unit`, Vitest): settings, schemas, CV content rules (no phone number, unnamed company, banned words), status, form parsing, file types, safe redirects, dates.
- **Browser tests** (Playwright) run in several projects, configured in `playwright.config.ts`:
  1. **`chromium`, `firefox`, `webkit`** run `tests/specs` in parallel: public pages and read-only dashboard checks, without 3D. `chromium-3d` then runs the tests tagged `@3d`, one at a time.
  2. **`admin-edits`** (Chromium, one worker) runs `tests/specs-admin` after the browser projects. These tests change content, so each creates its own items and deletes them.
  3. **`password-reset`** runs `tests/specs-last` last, because a reset signs out every session.
  4. **`database-down`** runs `tests/specs-db-down` against a second server whose database is unreachable.
- **Page objects** live in `tests/pages` (dashboard ones in `tests/pages/admin`), test data in `tests/data/*.json`, and fixtures in `tests/fixtures.ts`. The `adminPage` fixture signs in through the auth API. Each test gets its own `X-Forwarded-For`, so rate limits don't leak between tests.
- **Gotchas found the hard way:**
  - Next adds a `role="alert"` route announcer and dnd-kit adds a `role="status"` live region, so scope locators to `main` and skip the region.
  - Next keeps visited pages mounted (hidden), so element ids must be unique.
  - Wait for a Server Action's response (a POST with a `next-action` header) before reloading, or before visiting the site to check a change.
  - dnd-kit needs a short pause between keyboard steps in tests.
  - A server left running on :3100 is reused locally with its old build.
- **Accessibility:** axe (WCAG 2.2 A/AA) runs on every public page in both themes, the main dashboard pages, and the open delete dialog.

---

## 10. Recipes

- **Add a field to a content type:**
  1. Add it to the Zod schema in `src/content/schemas.ts`.
  2. Add a field entry in `src/admin/registry.ts`.
  3. Render it in the public component.
  4. Update `cv-content.ts` if seeded content should have it.
  5. Add tests.

  No migration is needed, since the data is JSON.
- **Add a new kind of uploaded file to content:**
  1. Store its media id in the item's data.
  2. Add it to `publishedMediaIds()` and `mediaInUse()`.
  3. Write an upload action modelled on `uploadSkillLogo`.
- **Change the database structure:** edit `src/db/schema`, run `npm run db:generate`, and commit the new file in `drizzle/`.
- **Add a public page:** put it under `src/app/(site)/`, read data only through `src/content/public.ts`, give it a title and description, and add it to `sitemap.ts`, the axe test and the 360 px test.

---

## 11. Rules that aren't obvious from the code

- **Content:**
  - Never invent facts; the source is Hani's CV.
  - No phone number on a page or in the repo; tests check for phone patterns.
  - No location. The site email is `info@hanifayed.me`.
  - The healthcare company in the Careers Portal project stays unnamed.
- **Workflow:**
  - One branch and pull request per phase; Hani merges.
  - `main` is protected by the "Full suite (Chromium, Firefox, WebKit)" check.
  - Free tools only.
  - Nothing is deployed until Hani approves the local version.
