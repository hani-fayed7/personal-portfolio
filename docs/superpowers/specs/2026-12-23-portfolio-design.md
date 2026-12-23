# Portfolio website: design

Approved by Hani on 2026-12-23. The full brief lives in the original request; this document records the decisions made on top of it.

## Intent

A portfolio for a QA engineer that proves its own quality: the site is tested by a real Playwright suite and shows the real, latest results to visitors. A playful "find the bugs" home opening, and a private dashboard to manage content without code.

## Decisions

| Topic | Decision |
|---|---|
| Visual direction | **D · Blueprint**: Space Grotesk (headings, body) + Space Mono (labels, counters, test data), signal blue accent `#0068C9` (dark `#5AB0FF`), faint measuring grid behind the home opening, corner brackets with `[✓]` markers as the check outlines. Light default, dark option. Green / amber / red reserved for real test statuses. |
| Runtime | Node 24 (Hostinger's newest supported). Next.js App Router, TypeScript, Tailwind, npm. |
| Database | MariaDB 11.8 locally (Hostinger shared plans run MariaDB). Drizzle ORM with the MySQL dialect. Confirm the live version with `SELECT VERSION();` when the Hostinger database is created. |
| Content model | Each content item has a draft and a published copy. Editing changes the draft; Publish copies it to published; Unpublish hides it. Public pages read published data only. Preview shows the draft to the signed-in admin. |
| Caching | Public pages are statically rendered and cached; publishing revalidates the affected pages by tag. When the database is down, the last cached pages are served. |
| Auth | Better Auth, email + password, sign-up disabled, rate-limited login, password reset by email. One admin (info@hanifayed.me) created by a one-time CLI script. Every admin page and server action checks the session and admin role on the server. |
| Uploads | Stored on disk in `UPLOADS_DIR` (outside the code, Git-ignored locally), served through a route handler, validated by type and size. Fallback if Hostinger loses the folder on redeploy: store in MariaDB with a size limit. |
| Email | Nodemailer over SMTP. Mailpit locally; the Hostinger mailbox live. |
| Contact | Validated in browser and server (shared Zod schema), honeypot field, rate limit stored in the database, saved to the database before success is shown. |
| Test results | A custom Playwright reporter posts a run summary to `POST /api/test-runs`, authenticated with a shared secret. The site shows only stored runs, labelled local / CI / live. Viewing never starts a run; no hard-coded passes. |
| Tests | Playwright + TypeScript, Page Object Model, test data in JSON, Chromium / Firefox / WebKit, axe accessibility checks. Tests are written in every phase. |
| CI | GitHub Actions on standard runners, temporary MariaDB in Docker per run. Main branch protected: merge only when tests pass. |
| Local commands | `npm run dev:all`, `npm run db:seed`, `npm run admin:create`, `npm run test:e2e`. |

## Content decisions

- Home intro: "I test web, mobile and API products, and build automated test suites that catch problems before release."
- Contact email on the site: info@hanifayed.me (not the CV's Outlook address). The phone number is not shown on site pages.
- The downloadable CV is Hani's full CV, phone number included (Hani's decision). The CV file stays out of the repository; the seed command loads it from a local folder (`SEED_ASSETS_DIR`).
- Geobaco percentages from the CV may be published.
- Careers Portal project: the healthcare company stays unnamed on the site; link the repository as it is (Hani will clean it up later).
- Photos: portrait (About), two robot photos (W.E R.E.S.C.U.E project), loaded from `SEED_ASSETS_DIR`.

## Approaches considered

- **Content drafts:** a status flag per row (simple, but edits to a published item go live immediately) vs. draft + published copies (chosen: safe editing, true preview) vs. a full revision history (more than needed).
- **Uploads:** disk folder outside the app (chosen, if it survives redeploys) vs. MariaDB blobs (fallback) vs. an external object store (ruled out: everything stays on Hostinger).
- **Builds on Hostinger:** build on Hostinger from GitHub (default) vs. build in GitHub Actions and deploy the output (fallback if Hostinger runs out of memory; ask Hani first).

## Phases

1. Foundation: setup, schema, auth, seed from CV, first tests, CI.
2. Public site: all pages, both themes, responsive, contact form.
3. Admin dashboard: content, drafts, preview, publish, uploads, messages.
4. Animations: home opening, magnifier and bugs, then the rest.
5. Tests section and polish: accessibility, Lighthouse ≥ 90, states.
6. Launch on Hostinger, after Hani approves the local version.

## Non-goals

Freelance services page, booking, payments, blog, multiple languages, several admin users, robot mesh animation.
