# Handover

For the agent that takes over this project from the previous one. Read it first, then `CLAUDE.md` (architecture and rules), then `plan.md` (what each phase delivered and what is left). The user is Hani Fayed, a QA engineer; this is their portfolio site.

**Keep this file current.** Hani asked for it to always be up to date. Update "Where things stand" and "Next step" whenever a pull request merges, a decision is made, or work stops partway. Replace old text instead of adding a log; Git keeps the history. This repository is public: no secrets, no phone number, no location, no personal email address in here.

Last updated: 2026-12-25.

## Where things stand

- Phases 1 to 5 are merged into `main` (pull requests 1 to 6). The last full run was clean here and in CI.
- The current branch is `redesign`, started from `main`. So far it holds the prototypes, this handover and the plan update; it has no pull request yet.
- Phase 6 (launch on Hostinger) is **on hold** at Hani's request until the redesign below is done. Nothing is deployed; the site only runs on Hani's computer.
- The repository is public. Hani asked whether it has to be; the answer given was no, with a recommendation to keep it public (a private repository on a free account loses the protection on `main`). Hani has not decided to change it.

## Next step: redesign the site

Hani's answer to what is wrong today (2026-12-25): the site looks static, basic and like a CV. They want it more interactive, with animations, 3D and impressive transitions, and QA shown in a creative way. Their ideas:

- Elements start broken or fallen, and get fixed, aligned or built as you scroll.
- Show the small fixes only a tester would notice: button width, spacing, padding, centring.
- Keep the bugs to catch, but make them more interactive.
- Show automated tests as animation: failing while things are broken, passing once fixed.
- Perhaps a button to run the tests and another to fix the bugs.

Direction suggested to Hani, **not approved yet**: one story, "this site shipped with bugs". Each bug is breaking something real on the page; catching it (or pressing the button) repairs that element and turns its check green. The checks measure the page live in the visitor's browser, so nothing shown is made up. One button that changes from "Run tests" to "Fix everything". The HTML stays correct and only transforms make it look broken; there is always a way to skip; reduced motion shows the finished site.

**First round of prototypes** (Collapse, Inspector, Infested; commit `67b38ec`). Hani's answer: likes all three and wants them mixed. Fallen pieces are fun to play with, but nobody can tell where each one belongs; the inspector's rulers are very nice; bugs that keep breaking things are a good idea, but they were far too big. Hani also wants a **completely new look**: new interface, brand and colours, nothing kept from today's.

**Hani's answer to the second round** (2026-12-25): rejected the colours and the brand look of all three. Then, in answers to direct questions:

- Feel: light and calm, precise and modern, "creative but not too much".
- On arrival the page is broken **but readable**: name, role and buttons can always be read. **Scrolling repairs it**, section by section, as one journey down the whole site; the button stays as a shortcut. Fixed things stay fixed, and scrolling is never locked.
- Keep: small bugs to catch, pixel rulers, picking pieces up, the page tipping into 3D. Running the tests should look better than it does now.
- Keep today's magnifier cursor (`PageBugHunt.tsx`), with its change into a button's border.
- For everyone, not one group of visitors. The visitor should end by contacting Hani.

`PRODUCT.md` holds these facts. The Impeccable critique scored the prototypes 23 of 40, with 31 findings, saved in `.impeccable/critique/` on this computer only. The ones to carry over: an early Skip is ignored while the 3D loads; a reload breaks the page again; phones have no menu, no checks, a page that is too wide, and pieces that block swiping; keyboard focus is lost after Run tests, Fix and Skip.

**In progress:** choosing the look from sketches before anything is built (Impeccable `concept-seed`, seed reference `seed:5ca7a14324085eb6`, plugin data sharing switched off by Hani). Candidates: *Eye test* (optician's chart and glass lenses, magenta), *Taken apart* (exploded view, white 3D parts on cool grey, orange only for what is not right yet) and *The usual*. The sketches are in `.impeccable/mocks/decision/` on this computer only. Next: build the scroll journey as a prototype in the chosen look.

**Second round** (2026-12-25), looks rejected; Hani has not commented on the behaviour yet, apart from the scrolling. One mixed behaviour in three new looks, at <http://localhost:3000/prototypes/opening> (keys 1, 2, 3, arrows, R to replay), in `src/app/prototypes/opening/`:

- *Crash test* (`CrashTest.tsx`): signal yellow and black, extra-wide Archivo, crash-test markers on letters and on their places, two test balls to throw.
- *Specimen* (`Specimen.tsx`): a museum drawer. Sage and deep green, Young Serif with Hanken Grotesk; six kinds of beetle, and caught ones stay on show in a tray.
- *Test card* (`TestCard.tsx`): a TV test pattern. Indigo and colour bars, the name as solid 3D letters (Unbounded), Figtree for text.

The behaviour, the same in all three (`engine.ts` for movement, `mix.tsx` for the page parts, checks and buttons): small bugs gnaw letters loose until the page falls down. A piece in the hand lights up its place and a ruler counts the distance; let go nearby, or just click it, and it goes home. Until they are caught, bugs go for pieces that were put back. "Run tests" shows six live checks, each can be fixed alone, and "Fix everything" sends a cursor after the bugs, then tips the page into 3D and measures every piece into place. Scrolling on or Skip leaves a repaired page. Reduced motion gets the finished page, with working checks.

The page returns 404 in production and nothing in the real site imports it. matter-js is a development dependency: make it a normal one when a look is built in. Checked in Chromium only, not Firefox or Safari. Not decided yet: a dark theme for the new look, and what happens to today's magnifier cursor and page-wide bug hunt.

**Hani asked whether the chosen version goes across the whole site.** Yes: the prototypes show only the opening (plus an About section with a crooked photo that straightens on scroll). The chosen look then goes across the whole site, each section with its own broken-then-fixed idea.

How to go on:

1. Hani picks a look, or asks for changes. Only Hani can start `/emil:prototype keep <name>` or `riff <name>`; a plain message is enough too.
2. Write the redesign plan in `docs/superpowers/plans/`, with the new look and one idea per section, and get it approved before writing product code.
3. Build it on the `redesign` branch (Phase 5b in `plan.md`), update the tests, then delete the prototype folder. `/emil:choreograph` is the suggested skill for the moving parts.
4. Content lives in the database and is separate from the look, so nothing has to be entered again. Keep the dashboard working.
5. The chosen look replaces the visual rules in `CLAUDE.md` (direction "D · Blueprint", fonts, colours). The content rules stay.

What is known about Hani's taste, from earlier feedback:

- Likes movement and interaction: asked for research into animated and 3D sites (awwwards.com, app.envato.com, motionsites.ai, omar-fayed.me) and chose the most animated option.
- Likes the bug hunt. It started in the opening only; Hani asked for it across the whole page.
- Wanted the magnifier cursor small, always on, enlarging everything, wrapping around buttons, and on the dashboard too.
- Wants small bugs, and pieces that show where they belong.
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
| No online test copy | Decided 2026-12-25: the site stays local, then goes to Hostinger once. GitHub Pages, Vercel and Netlify were considered and dropped. GitHub Pages is still switched on in the repository settings, with nothing published. |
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
