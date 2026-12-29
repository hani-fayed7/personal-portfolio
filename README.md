# Hani Fayed: portfolio

The source of [hanifayed.me](https://hanifayed.me): a portfolio for a QA engineer, tested by its own Playwright suite, with a private admin dashboard for editing content.

Built with Next.js 16, TypeScript, Tailwind CSS, MariaDB (Drizzle ORM), Better Auth and Playwright.

> **Status:** phase 5c, a redesign of the whole public site, on the branch `phase-ui/ux`. Start with [HANDOVER.md](HANDOVER.md) and the [redesign brief](docs/redesign-brief.md). The Hostinger launch comes in phase 6.

## What you need

| Tool | Version | Check with |
|---|---|---|
| Node.js | 24 (see `.nvmrc`) | `node --version` |
| Docker Desktop | running | `docker info` |
| Git | any recent | `git --version` |

With nvm for Windows: `nvm install 24` then `nvm use 24`.

## First-time setup

```bash
npm install
npm run setup            # creates .env.local and .env.test with random local passwords
npm run dev:all          # starts MariaDB + Mailpit in Docker, updates the database, runs the site
```

In a second terminal, once the site is running:

```bash
npm run db:seed          # loads the CV content, the CV file and photos as starting data
npm run admin:create     # creates the admin account (asks for a password)
```

Without the real CV and photos, `db:seed` loads the text only. For small stand-in files, set `SEED_ASSETS_DIR` in `.env.local` to the full path of `tests/data/seed-assets` first.

Then open:

- the site: <http://localhost:3000>
- the admin dashboard: <http://localhost:3000/admin>
- the local email inbox (Mailpit): <http://localhost:8025>. Password reset emails land here; nothing is really sent.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev:all` | Starts Docker services, applies migrations, runs the site at <http://localhost:3000> |
| `npm run db:seed` | Loads the CV content. Refuses if content exists; `npm run db:seed -- --force` replaces content and media (never the admin account or messages) |
| `npm run admin:create` | Creates the one admin account, `info@hanifayed.me` |
| `npm run test:e2e` | Runs the Playwright suite on Chromium, Firefox and WebKit against a production build and the separate test database |
| `npm run test:server` | Prepares the test database and starts a production build at <http://localhost:3100> (Playwright starts it for you) |
| `npm run test:unit` | Runs the unit tests (Vitest) |
| `npm run lint` | Lints the code |
| `npm run journey:pictures` | Makes the still pictures of the 3D objects again |
| `npm run db:generate` | Creates a migration after changing `src/db/schema` |
| `npm run db:migrate` | Applies migrations |
| `docker compose down` | Stops the Docker services (data is kept in a Docker volume) |

## Environment variables

Every setting that differs between local and live is an environment variable, so moving to Hostinger needs no code changes. `.env.example` lists them all with empty values. Locally, `npm run setup` fills them in. Live, they are entered in hPanel. Use different passwords and secrets for local and live.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MariaDB connection, `mysql://user:password@host:port/database` |
| `MARIADB_*` | Local Docker database only |
| `BETTER_AUTH_SECRET` | Signs login sessions. 32+ random characters |
| `BETTER_AUTH_URL` | The site's address, used by the login system |
| `SITE_URL` | The site's public address |
| `UPLOADS_DIR` | Absolute path of the folder for uploaded images and the CV, outside the code |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Outgoing email. Locally Mailpit on port 1025 |
| `MAIL_FROM` | Sender of outgoing email |
| `SEED_ASSETS_DIR` | Optional. Folder with `Hani-Fayed-CV.pdf`, `portrait.jpg`, `robot-studio.jpg`, `robot-outdoor.jpg` for `npm run db:seed` |

The site refuses to start if a required variable is missing or invalid, and names each one.

The CV file and photos are **never committed**. They live in `SEED_ASSETS_DIR` (by default `../portfolio-assets`) and are copied into `UPLOADS_DIR` by the seed command. Later changes are made in the dashboard.

## Tests

```bash
npm run test:e2e                       # the whole suite
npx playwright test --project=chromium # one browser (without 3D)
npx playwright test --project=chromium-3d --no-deps  # the tests that need the 3D world
npx playwright test --ui               # watch tests step by step
npx playwright show-report             # open the last HTML report
```

How the suite is organised:

- `tests/specs`: the test files, one per feature. Tests tagged `@3d` need the 3D world and run one at a time in their own project, after the other browsers, because a test browser without a graphics card uses the whole processor for it.
- `tests/pages`: page objects (locators and actions, no assertions).
- `tests/data`: test data as JSON.
- `tests/fixtures.ts`: shared fixtures. Each test gets its own client IP so login limits don't leak between tests.
- Before the browsers start, `npm run test:server` empties the **test** database (it refuses to touch any database not ending in `_test`), applies migrations, loads the CV content with fake files from `tests/data/seed-assets`, creates the admin account, then builds and starts the site. The build comes after the data because public pages are prerendered from published content.
- `tests/specs-admin`: dashboard tests that change content. They run after the browser projects, one at a time, in Chromium, so public-page tests never see half-made test content. Each test creates its own items and deletes them.
- `tests/specs-last`: runs after all browsers. The password-reset test signs out every session, so it goes last.
- `tests/specs-db-down`: the same build, started a second time (port 3101) with a database address where nothing listens. Published pages must still load from the cache; the CV download, the dashboard and the health check must say plainly that something is unavailable.
- `tests/unit`: Vitest unit tests.

If Vitest fails on Windows with "Cannot read properties of undefined (reading 'config')", the terminal's folder has a lowercase drive letter (`c:\dev\…`). Run `cd C:\dev\personal-portfolio` with a capital C and try again: with a lowercase one Vitest loads itself twice.

The tests never touch the development or live database. Locally they use `portfolio_test` on the Docker MariaDB. In GitHub Actions every run gets its own temporary MariaDB and Mailpit.

## Continuous integration

`.github/workflows/e2e.yml` runs lint, type checks, unit tests and the full Playwright suite on every pull request, on every push to `main`, and on demand (Actions › Tests › Run workflow, available to people with write access). The HTML report is attached to each run for 14 days.

## Admin dashboard

Sign in at <http://localhost:3000/admin>. From there you can:

- edit Home and About (name, role, intro, About text, links, portrait, the logo at the top left and the browser tab's icon)
- add, edit, reorder and delete experience, projects, skills, certifications, education and languages
- link each skill to the jobs and projects where you used it, and to its website
- save a **draft**, **preview** it on the real pages (only you see it), then **publish** or **unpublish**
- add project images with a description, replace or remove the CV, delete unused images
- read contact messages, mark them read or unread, reply by email, delete them

Status words: *Draft only* (never published), *Published* (the site shows exactly this), *Unpublished changes* (the site still shows the previous version). Reordering takes effect at once. A new CV is live as soon as it is uploaded. Deleting always asks first.

## Admin account

- There is one account: `info@hanifayed.me`. Public sign-up is turned off.
- Create it once with `npm run admin:create`. The script asks for the password; it never goes through a web page.
- Forgot the password? Use "Forgot your password?" on the login page. Locally the email appears in Mailpit.
- Logins are limited to 5 attempts a minute per IP address.
- Every admin page and action checks the session on the server.

## The journey

The home page is one journey: a blue line starts at the "y" of the name and leads past an object for every job, the skills, the certificates and every project, to Contact. A small bug runs ahead and can be caught at the end.

- **Text** is normal HTML from the server (`src/components/journey/Stops.tsx`), readable before any script runs. `content.ts` turns the published content into the list of stops.
- **The 3D world** (three.js) loads after the page. `engine.ts` builds it and draws it from the scroll position; the page scrolls normally. `fly.ts` holds the camera's path, `line.ts` the line, `models.ts` one builder per object.
- **Choosing an object:** jobs and projects have a "3D object" field in the dashboard. "Choose for me" leaves it to the site; content it doesn't know gets a general object.
- **Projects and jobs** open in a sheet over the journey. Escape, Close, pressing beside it and the browser's Back button all close it. Each project also has its own page, for links and new tabs.
- **The still version** shows the same content with pictures: with reduced motion, without 3D, when the 3D can't be downloaded, or when the computer is too slow for it (`pace.ts` first lowers the detail). The pictures are in `public/journey`. After changing an object, make them again with `npm run journey:pictures`.
- **Magnifier cursor:** with a mouse the cursor is a small magnifier that enlarges the page and the 3D under it (`src/components/site/magnifier-*.ts`). Over a link or button it wraps around the control's border. The dashboard has it too. Text fields keep the normal cursor.
- **Elsewhere:** pages wipe in, the theme spreads from its button (View Transitions), and the SauceDemo squares fill in (`SuiteGrid.tsx`).
- Decorative layers are hidden from screen readers. Everything in 3D that can be pressed is also a normal button or link in the text.

## Public pages and caching

Public pages read only published content, through cached loaders in `src/content/public.ts`. Pages are prerendered and stay cached until content is published again, so they keep loading if the database is briefly unavailable. Unknown project addresses return a real 404 (checked in `src/proxy.ts`).

Every publish refreshes the cache straight away, and again a few seconds later (`src/admin/content-changed.ts`): Next stamps a stored page with the time its build finished, so a page built while the publish happened could otherwise keep the old content. For the same reason the dashboard never preloads public pages.

Each page has a picture for link previews (`opengraph-image.tsx`, drawn by `src/lib/share-card.tsx` from published content).

## Security headers

Every response carries a content security policy limited to the site itself, `frame-ancestors 'none'`, `nosniff`, a referrer policy, a permissions policy and `Cross-Origin-Opener-Policy` (`next.config.ts`). Over https the policy also upgrades insecure requests and adds HSTS. Pages are prerendered, so the policy can't use nonces; Next's inline scripts need `'unsafe-inline'`.

## Contact form

Messages are checked in the browser and on the server, saved to the database, and shown in the dashboard. A hidden field catches bots, and each visitor can send 5 messages an hour.

## Uploads

Uploaded files are stored in `UPLOADS_DIR`, outside the code, under random file names, and recorded in the `media` table. Locally that is `./uploads`, which Git ignores. `/media/<id>` serves a file only when published content uses it; `/cv` serves the current CV as `Hani-Fayed-CV.pdf`.

## Deploying

Covered in phase 6 (Hostinger).
