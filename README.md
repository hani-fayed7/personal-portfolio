# Hani Fayed: portfolio

The source of [hanifayed.me](https://hanifayed.me): a portfolio for a QA engineer, tested by its own Playwright suite, with a private admin dashboard for editing content.

Built with Next.js 16, TypeScript, Tailwind CSS, MariaDB (Drizzle ORM), Better Auth and Playwright.

> **Status:** phase 1 (foundation). The public pages arrive in phase 2, the content editor in phase 3.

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

Then open:

- the site: <http://localhost:3000>
- the admin dashboard: <http://localhost:3000/admin>
- the local email inbox (Mailpit): <http://localhost:8025>. Password reset emails land here; nothing is really sent.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev:all` | Starts Docker services, applies migrations, runs the site at <http://localhost:3000> |
| `npm run db:seed` | Loads the CV content. Refuses if content exists; `npm run db:seed -- --force` replaces content and media (never the admin account, messages or test runs) |
| `npm run admin:create` | Creates the one admin account, `info@hanifayed.me` |
| `npm run test:e2e` | Runs the Playwright suite on Chromium, Firefox and WebKit against a production build and the separate test database |
| `npm run test:unit` | Runs the unit tests (Vitest) |
| `npm run lint` | Lints the code |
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
| `TEST_RESULTS_SECRET` | Shared secret GitHub Actions uses to send test results to the site |
| `SEED_ASSETS_DIR` | Optional. Folder with `Hani-Fayed-CV.pdf`, `portrait.jpg`, `robot-studio.jpg`, `robot-outdoor.jpg` for `npm run db:seed` |

The site refuses to start if a required variable is missing or invalid, and names each one.

The CV file and photos are **never committed**. They live in `SEED_ASSETS_DIR` (by default `../portfolio-assets`) and are copied into `UPLOADS_DIR` by the seed command. Later changes are made in the dashboard.

## Tests

```bash
npm run test:e2e                       # the whole suite
npx playwright test --project=chromium # one browser
npx playwright test --ui               # watch tests step by step
npx playwright show-report             # open the last HTML report
```

How the suite is organised:

- `tests/specs`: the test files, one per feature.
- `tests/pages`: page objects (locators and actions, no assertions).
- `tests/data`: test data as JSON.
- `tests/fixtures.ts`: shared fixtures. Each test gets its own client IP so login limits don't leak between tests.
- `tests/setup`: runs first. It empties the **test** database (it refuses to touch any database not ending in `_test`), applies migrations, loads the CV content and creates the admin account.
- `tests/specs-last`: runs after all browsers. The password-reset test signs out every session, so it goes last.
- `tests/unit`: Vitest unit tests.

The tests never touch the development or live database. Locally they use `portfolio_test` on the Docker MariaDB. In GitHub Actions every run gets its own temporary MariaDB and Mailpit.

## Continuous integration

`.github/workflows/e2e.yml` runs lint, type checks, unit tests and the full Playwright suite on every pull request, on every push to `main`, and on demand (Actions › Tests › Run workflow, available to people with write access). The HTML report is attached to each run for 14 days.

## Admin account

- There is one account: `info@hanifayed.me`. Public sign-up is turned off.
- Create it once with `npm run admin:create`. The script asks for the password; it never goes through a web page.
- Forgot the password? Use "Forgot your password?" on the login page. Locally the email appears in Mailpit.
- Logins are limited to 5 attempts a minute per IP address.
- Every admin page and action checks the session on the server.

## Uploads

Uploaded files are stored in `UPLOADS_DIR`, outside the code, under random file names, and recorded in the `media` table. Locally that is `./uploads`, which Git ignores.

## Deploying

Covered in phase 6 (Hostinger).
