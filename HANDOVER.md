# Handover

For the agent that takes over this project from the previous one. Read it first, then `CLAUDE.md` (architecture and rules), then `plan.md` (what each phase delivered and what is left). The user is Hani Fayed, a QA engineer; this is their portfolio site.

**Keep this file current.** Hani asked for it to always be up to date. Update "Where things stand" and "Next step" whenever a pull request merges, a decision is made, or work stops partway. Replace old text instead of adding a log; Git keeps the history. This repository is public: no secrets, no phone number, no location, no personal email address in here.

Last updated: 2026-12-25.

## Where things stand

- Phases 1 to 5 are merged into `main` (pull requests 1 to 6). The last full run was clean here and in CI.
- The current branch is `redesign`, started from `main`. So far it holds only this handover and the plan update; it has no pull request yet.
- Phase 6 (launch on Hostinger) is **on hold** at Hani's request until the redesign below is done. Nothing is deployed; the site only runs on Hani's computer.
- The repository is public. Hani asked whether it has to be; the answer given was no, with a recommendation to keep it public (a private repository on a free account loses the protection on `main`). Hani has not decided to change it.

## Asked on 2026-12-25: a free online test copy

Hani wants a free test copy online that deploys itself through GitHub Actions on every push or merge to `main`. The real launch stays on Hostinger. Hani first asked for GitHub, then whether Netlify or Vercel can run the **full** site.

- **GitHub Pages:** public pages only (no dashboard, login or contact form). It is switched on for the repository, nothing is published.
- **Vercel (recommended to Hani):** runs the full site. Netlify is less suited: `src/proxy.ts` reads the database with mysql2, and Netlify runs that part on its edge network. This was judged from the docs, not tried.
- Neither has a free MySQL database or keeps uploaded files on disk. Suggested: TiDB Cloud Starter (free, MySQL-compatible, needs TLS, foreign keys are marked experimental) and storing uploads in the database, which `plan.md` already names as the fallback for Hostinger. Aiven's free MySQL was shut down on 2026-12-21.
- Vercel limits that matter: personal, non-commercial use; request bodies up to 4.5 MB, so larger uploads fail there.
- The copy should ask search engines not to list it. The real photos and CV are not in the repository.
- **Waiting for Hani's go-ahead** on Vercel with TiDB. Hani creates the accounts and enters the secrets.

## Next step: redesign the site

Hani wants to change the site's UI/UX, design and look before launch. Nothing has been designed yet. These two questions were asked and **not answered yet**:

1. What bothers you or feels wrong when you look at the site today?
2. What would you like someone to feel or remember after visiting it?

Hani was also invited to send sites they like, sketches, or a finished design.

How to go on:

1. Get those answers. Don't propose a look before then.
2. Show two or three directions with visuals, recommend one, and let Hani choose. Don't write product code before they approve a design.
3. Work on the `redesign` branch. The redesign is Phase 5b in `plan.md`; once Hani approves a direction, write its plan in `docs/superpowers/plans/`.
4. Content lives in the database and is separate from the look, so nothing has to be entered again. Keep the dashboard working.
5. The visual rules in `CLAUDE.md` (direction "D · Blueprint", fonts, colours) may be replaced by whatever Hani approves. The content rules stay.

What is known about Hani's taste, from earlier feedback:

- Likes movement and interaction: asked for research into animated and 3D sites (awwwards.com, app.envato.com, motionsites.ai, omar-fayed.me) and chose the most animated option.
- Likes the bug hunt. It started in the opening only; Hani asked for it across the whole page.
- Wanted the magnifier cursor small, always on, enlarging everything, wrapping around buttons, and on the dashboard too.
- Removes explanatory hint text and clutter. Chose "Projects" over "Work".
- May want an interactive or animated idea about tests later. Not real-time, and it must not look like real results.

## Decisions that are easy to undo by mistake

| Decision | Detail |
|---|---|
| No test results on the site | Storing and showing real Playwright runs was built in Phase 5, then removed. The code is in the history before commit `c4b16fa`. |
| Content | Only facts from Hani's CV. No invented numbers, clients or results. No phone number and no location on the site or in the repository. |
| Email | `info@hanifayed.me` everywhere on the site. |
| Careers Portal project | The company stays unnamed on the site. The linked repository still names it; Hani will clean that up. |
| CV | Real files are in `C:\dev\portfolio-assets`, never committed. `Hani-Fayed-CV.pdf` is the current one, `Hani-Fayed-CV-previous.pdf` the old one. The PDF in `tests/data/seed-assets` must stay the small fake: a real CV was once found there and kept out of the commits. |
| Costs | Free tools and plans only. Ask before anything that costs money. |
| CI | One job, not split. It takes 6 to 11 minutes, and `main` requires that exact check name. |
| Hosting | Never change an existing website, DNS record or mailbox without asking. Hani enters live settings in hPanel; never ask for secrets in the chat. |

## Working with Hani

- One branch and one pull request per phase. Hani reviews. **Merge only when Hani says so**, and only when the checks are green.
- Hani often sends new requests or screenshots while work is running. Fold them in, and answer each one in the final message.
- Write in plain English and lead with the result. Explain technical terms. Say plainly what failed, what was skipped and what is unproven.
- Give Windows PowerShell commands, and say `npm.cmd` and `npx.cmd`: PowerShell on this computer blocks `npm` and `npx`.
- When a GitHub login needs a device code, start it and give Hani the code.
- Hani uses the site on `http://localhost:3000` while you work. Leave that dev server running, and don't touch the development database unless asked.
- Nobody but Hani has the dashboard password. Tests create their own admin.

## How work is checked

Write a failing test first, then the fix. Before a commit, all of these must be clean:

```bash
npm run lint
npx tsc --noEmit
npx vitest run          # 59 tests
npx playwright test     # about 5 to 6 minutes; last full run: 490 passed, 27 skipped
```

Then push, open the pull request and wait for CI. Commit messages and pull request descriptions end with the attribution line your own instructions give. For a phase, also run Lighthouse (mobile) on the home, contact and one project page; the target is 90 or more. Last result: 96 to 100 for performance, 100 for the rest.

When a test fails now and then, find out why from its trace before changing anything. Most of the "flaky" tests here turned out to be real bugs or races.

## Traps on this computer

- **Node:** version 24, at `C:\nvm4w\nodejs`. Some shells have an old PATH: `export PATH=/c/nvm4w/nodejs:$PATH`. The GitHub CLI is in `C:\Program Files\GitHub CLI`.
- **Capital C:** run from `C:\dev\…`. From `c:\dev\…` Vitest always fails with "Cannot read properties of undefined (reading 'config')".
- **Ports:** 3000 is Hani's dev server. 3100 and 3101 are the test servers. Playwright reuses whatever runs on them, including an old build, so make sure both are free after a code change. Stopping the npm process may leave its server running.
- **Git Bash** rewrites arguments such as `/projects/x` into Windows paths. Set `MSYS_NO_PATHCONV=1`.
- **Line endings:** files may be CRLF on disk; Git's warnings about it are harmless. There is no Prettier setup: don't run Prettier, it reflows whole files.
- **Services:** MariaDB (port 3307) and Mailpit (8025) run in Docker. `npm run dev:all` starts them, applies migrations and starts the site.
- **Caching:** a change made straight in the database does not show on the site until something is published from the dashboard or the dev server restarts.

## Parts that took the most work to get right

- **Magnifier cursor** (`PageBugHunt.tsx`, `magnifier-lens.ts`): the lens is a copy of the page in a closed shadow root, lined up on the element under the mouse, and kept in step by copying attribute and scroll changes. It is created on the first mouse move, and sits in the browser's top layer so dialogs don't cover it. Known gap: a few pixels off at the right edge of the certification carousel.
- **Publishing** (`src/admin/content-changed.ts`): the cache is expired twice, and the dashboard never preloads public pages. Without both, the old page could stay online after a publish.
- **3D window** (`BlueprintScene.tsx`): plain three.js, wide screens with a mouse only. It is left out when WebGL or its file is unavailable.
- **Contact limit** (`contact-rate-limit.ts`): one atomic upsert. Reading the row first deadlocks when two new visitors write at once.
- **Project pages** use `instant = false` instead of a Suspense wrapper, so the title can morph from the list.

## Open items

- WebKit sometimes fails a hover test under load (tilting cards, skill highlight). The cause is unknown. Already ruled out: listeners attached too late (skills), and the card still moving when measured (tilt). Look at the trace of the next failure.
- The Careers Portal project's "What I found" text is empty, because the CV doesn't say. Hani can add it in the dashboard.
- The login form says "Email or password is incorrect" for any server error.
- `npm audit` reports an old esbuild that only the database tooling uses.
- Before launch: Better Auth needs its trusted proxy settings on Hostinger, or the login limit won't see real visitor addresses. The same goes for the contact form's limit (`src/lib/client-ip.ts`). The full launch list is in `plan.md`, Phase 6.

## Where to find more

- `CLAUDE.md`: architecture, commands, test setup, content rules. `README.md`: setup and how each part works.
- `docs/superpowers/specs/2026-12-23-portfolio-design.md`: the original design. Its test results part no longer applies.
- `docs/superpowers/plans/`: one plan per phase.
- `.superpowers/sdd/<plan>/progress.md`: decisions and evidence per task. On this computer only, not in Git.
- Design canvas of the current look: <https://claude.ai/artifact/4PNTw12SUPcebamWbKmhVU>
