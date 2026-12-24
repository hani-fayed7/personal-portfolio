# Phase 5: Tests section and polish

**Goal:** the Tests section shows the site's real, latest Playwright results; the site is hardened (security headers, states, a social preview image); and the known intermittent problems are fixed at their cause.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md` (Phases, Test results). Scope from `plan.md`, Phase 5.

> **Changed on 2026-12-24:** tasks 2 to 5 (results endpoint, reporter, Tests section, its animation) were built and then removed at Hani's request. The site no longer stores or shows test runs.

## Constraints

- Never a hard-coded pass. The site shows only stored runs, labelled local, CI or live. Viewing never starts a run. Missing results are said plainly; failures are shown honestly.
- The results endpoint accepts only requests with the shared secret (`TEST_RESULTS_SECRET`), compared in constant time, and rejects anything that doesn't match the schema.
- No secrets in the repo or in test output. CI gets its secret from the workflow (a throwaway value per run, like the others).
- Plain English check names: the reporter sends each test's title as written; tests are already named in plain English.
- Reduced motion gives a still version; decorative layers stay hidden from screen readers.
- Lighthouse 90 or more on mobile for performance, accessibility, best practices and SEO.

## Tasks

1. **Stale page right after a publish (found in phase 4b).** In some full runs a visitor got the old page after a publish, while the database had the new content.
   - Find the cause first: reproduce it with a test that loads the page while a publish happens, and check which render stored the old content.
   - Fix it where it starts. Candidate: a render that began before the publish finishes after it and stores old data; expire the tag again once such renders are done.
   - Tests: a page loaded during a publish never leaves the site showing the old content afterwards.
2. **Results endpoint.** `POST /api/test-runs` stores a run and its checks.
   - Secret in a header, constant-time check; Zod schema for the body; size limit; 401 for a wrong secret, 400 for a bad body, 201 when stored.
   - The content tag is refreshed so the Tests section updates.
   - Tests: unit tests for the schema and the secret check; API tests for each answer.
3. **Playwright reporter.** `tests/support/results-reporter.ts` collects each test's title, status, browsers and time, and posts one run at the end.
   - It runs only when `TEST_RESULTS_URL` and `TEST_RESULTS_SECRET` are set, and never fails the run if posting fails (it says so in the output).
   - Environment: local, CI (from `CI`) or live. A link to the run on GitHub when there is one.
   - CI posts its results to the CI test server; local runs post only when asked.
   - Tests: unit tests for turning Playwright results into the body (flaky, skipped, several browsers for one test).
4. **Tests section.** Each check in plain English with its result and browsers, the run time, the environment, when it ran and a link to the run. Failures shown as failures. "No test results have been published yet" when there are none.
   - The admin's Test runs page lists stored runs and can delete one.
   - Tests: with a stored passing run, a failing run, and none.
5. **Tests section animation.** The checks tick through in order, then settle on the stored results. Still with reduced motion.
   - Tests: the final state matches the stored results; reduced motion shows it at once.
6. **Security headers.** CSP (with what Next, three.js and the fonts need), `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
   - Tests: the headers are present; no CSP errors on the main pages in the console.
7. **Social preview image.** A generated Open Graph image (name, role, blueprint style) for the site and each project.
   - Tests: the meta tags point to an image that loads.
8. **States.** Helpful empty, loading and error screens everywhere; cached pages still load when the database is down.
   - Tests: an error screen offers a way back; the dashboard's empty lists say what to do.
9. **Intermittent tests.** The WebKit skill-highlight hover test. The local Vitest start-up error ("reading 'config'"): find the cause or document it.
10. **CI speed.** Split the suite across jobs (browsers or shards) so CI is faster than about 20 minutes, keeping one required check.
11. **Wrap-up.** README and `plan.md`, a Lighthouse check, the full suite, then the PR.
