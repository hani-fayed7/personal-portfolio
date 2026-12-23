# Phase 2: Public Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every public page (home with About, Experience, Skills, Projects and Tests sections; one page per project; Contact), responsive from 360 px, light and dark themes, a working contact form, CV download and image serving, all from published database content.

**Architecture:** Server Components read published content through cached loaders (`"use cache"`, `cacheLife("max")`, `cacheTag`) in `src/content/public.ts`, so pages are prerendered and survive a database outage; Phase 3 publishing calls `updateTag`. Files are served by route handlers that only serve media referenced by published content. The contact form is a Server Action validated with a shared Zod schema.

**Tech Stack:** as Phase 1, plus `next/image` (sharp) for photos.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md` and the original brief.

## Global Constraints

- Direction D · Blueprint: Space Grotesk (headings, body) and Space Mono (dates, counts, test data only); colour tokens already in `globals.css`; the measuring grid only behind the home opening. Green / amber / red only for test statuses.
- Light theme by default regardless of system setting; dark is opt-in and remembered; no flash of the wrong theme.
- No animations in this phase (Phase 4). No typing effects, no fade-in on sections.
- Copy: plain English, sentence case, no all-caps labels, no "results-driven" / "passionate", no middle-dot meta strings, no arrows appended to links.
- Site email `info@hanifayed.me`; phone never on a page; the healthcare company unnamed.
- Public pages read `published` columns only.
- Works from 360 px; full keyboard use; WCAG 2.2 AA contrast; axe clean in both themes.

## Review Focus

1. **A visitor guesses a media id of an unpublished upload** → 404, never the file. Pinned in Task 2 (`media.spec.ts`).
2. **Contact form posted without JavaScript or with the hidden trap field filled** → no message saved, no error leaked; a filled trap still shows the normal success message. Pinned in Task 6.
3. **An unknown project slug** → the site's 404 page with a way home, not an error. Pinned in Task 4.
4. **No CV uploaded** → no "Download CV" button and `/cv` answers 404. Pinned in Task 2.
5. **No test results stored yet** → the Tests section says so plainly; never a pass. Pinned in Task 3.

---

### Task 1: Test server and fixtures

- [ ] `npm run test:server` = reset test DB → migrate → seed → create admin → `next build` → start standalone. Playwright `webServer` uses it; the `setup` project is removed (the database must be ready before the build prerenders pages).
- [ ] `tests/data/seed-assets/`: a small fake `Hani-Fayed-CV.pdf` ("Test CV") and three tiny generated JPEGs with the real file names. Playwright sets `SEED_ASSETS_DIR` to this folder when it is empty.
- [ ] Verify: the Phase 1 suite still passes.

### Task 2: Public data loaders, media and CV routes

**Interfaces (produced):** in `src/content/public.ts`, all cached with tag `content`:
`getSite(): Promise<SiteSettingsData | null>`, `getExperiences()`, `getProjects()`, `getProjectBySlug(slug)`, `getSkills()`, `getCertifications()`, `getEducation()`, `getLanguages()` (each returns `{ id, ...data }[]` in `position` order, published only), `getPublishedMediaIds(): Promise<Set<string>>`, `getLatestTestRun(): Promise<TestRunWithChecks | null>`.
Routes: `GET /media/[id]` (published media only, `Cache-Control: public, max-age=31536000, immutable`), `GET /cv` (current published CV as `Hani-Fayed-CV.pdf`, attachment, `no-cache`), 404 otherwise.

- [ ] Tests first: `media.spec.ts`: the portrait id from the home page loads with an image type; a random UUID → 404; `/cv` → 200 `application/pdf` with attachment filename `Hani-Fayed-CV.pdf`. Unit test: `publishedMediaIds(site, projects)` collects portrait, CV and project image ids only.

### Task 3: Layout, header, theme, footer, home page

- [ ] Header: "HF/" home link, nav (Work, Experience, Skills, Tests, Contact), theme button "Switch to dark theme" / "Switch to light theme"; below 768 px a "Menu" disclosure button. Skip link "Skip to content".
- [ ] Theme: inline head script reads `localStorage.theme` before paint; button toggles `data-theme` and stores it.
- [ ] Home sections, in order, each a `<section>` with an `h2` and id: opening (`h1` name, role line "QA Engineer in Beirut, Lebanon", intro, "View my work" → `#work`, "Download CV" → `/cv` only when a CV is published), `#about` (portrait, bio, education, languages), `#experience` (timeline rows: dates in mono, role, company, type, bullets), `#skills` (groups Languages / Tools / Ways of testing; certifications list), `#work` (SauceDemo featured first, then the others; each links to its page), `#tests` (latest run or "No test results have been published yet."). Footer: email, LinkedIn, GitHub.
- [ ] Tests: `home.spec.ts` (name, intro, every job company, every project title in order, skill groups, certifications, no phone number in the HTML), `navigation.spec.ts` (each nav link reaches its section; mobile menu opens and closes with keyboard), `theme.spec.ts` (default light; toggle sets dark; dark survives reload), `responsive.spec.ts` (no horizontal scroll at 360 px on every page).

### Task 4: Project pages

- [ ] `/projects/[slug]`: `generateStaticParams` from published slugs (placeholder when none), sections "The problem", "My approach", "What I found" (omitted when empty), "Highlights", "Tools", "Links", images with alt text. SauceDemo shows a static 64-square grid captioned "An illustration of the suite's 64 tests, not a live run." Metadata title and description per project.
- [ ] Tests: `project.spec.ts` (each project opens from the home page; SauceDemo shows 64 squares and the caption; robot shows both photos with alt text; links point to the right repositories; unknown slug → 404 page with a link home).

### Task 5: Not found, error, loading, metadata, sitemap

- [ ] `not-found.tsx` ("This page doesn't exist." + link home), `error.tsx` (retry button), `sitemap.ts`, `robots.ts` (disallow `/admin`), metadata base from `SITE_URL`.
- [ ] Tests: `seo.spec.ts` (each page has a unique title and description; sitemap lists home, contact and the three projects; robots disallows /admin).

### Task 6: Contact page and form

**Interfaces:** `ContactInput` Zod schema in `src/content/contact.ts` (name 1–120, email, message 10–5000, `website` honeypot must be empty); `sendContactMessage(prev, formData): Promise<ContactState>` Server Action; `checkContactRateLimit(ipHash): Promise<boolean>` (5 messages per hour per IP).

- [ ] `/contact`: heading, line with `info@hanifayed.me`, LinkedIn and GitHub links; form Name, Email, Message, hidden `website` field; button "Send message" → "Sending…" → check mark + "Message sent. Thanks, I'll reply by email." only after the row is saved. Field errors under each field and an error summary.
- [ ] Tests (written first): `contact.spec.ts`: empty submit shows three field errors; invalid email error; valid message saved (row count +1) and success shown; trap field filled → success shown but nothing saved; sixth message within an hour → "You've sent several messages already. Try again later, or email info@hanifayed.me."; unit tests for `ContactInput`.

### Task 7: Accessibility and both themes; PR

- [ ] Extend `accessibility.spec.ts` to every public page in light and dark.
- [ ] README: new commands. Full suite green locally and in CI; open "Phase 2: Public site" PR.
