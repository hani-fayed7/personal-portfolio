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

**First round of prototypes** (Collapse, Inspector, Infested; commit `67b38ec`). Hani's answer: likes all three and wants them mixed. Fallen pieces are fun to play with, but nobody can tell where each one belongs; the inspector's rulers are very nice; bugs that keep breaking things are a good idea, but they were far too big. Hani also wants a **completely new look**: new interface, brand and colours, nothing kept from today's.

**Hani's answer to the second round** (2026-12-25): rejected the colours and the brand look of all three. Then, in answers to direct questions:

- Feel: light and calm, precise and modern, "creative but not too much".
- On arrival the page is broken **but readable**: name, role and buttons can always be read. **Scrolling repairs it**, section by section, as one journey down the whole site; the button stays as a shortcut. Fixed things stay fixed, and scrolling is never locked.
- Keep: small bugs to catch, pixel rulers, picking pieces up, the page tipping into 3D. Running the tests should look better than it does now.
- Keep today's magnifier cursor (`PageBugHunt.tsx`), with its change into a button's border.
- For everyone, not one group of visitors. The visitor should end by contacting Hani.

`PRODUCT.md` holds these facts. The Impeccable critique scored the prototypes 23 of 40, with 31 findings, saved in `.impeccable/critique/` on this computer only. The ones to carry over: an early Skip is ignored while the 3D loads; a reload breaks the page again; phones have no menu, no checks, a page that is too wide, and pieces that block swiping; keyboard focus is lost after Run tests, Fix and Skip.

**Third round: "Taken apart", rejected** (Hani, 2026-12-25: "I didn't like it"; no details yet on what). Picked from three sketches, then built as a scroll journey in `src/app/prototypes/journey/` (on this computer only, never committed; <http://localhost:3000/prototypes/journey>): white plates on pale grey, orange for what is out of place, a 3D model of the page as the progress sign. Work on it stopped partway through the fixes from a design review. The parts that work and could be reused: `Part.tsx` and `engine.ts` (pieces that follow the scroll and click into place), `measure.ts` and `checks.ts` (live measuring), `bugs.ts` (3D bugs with real buttons).

**What Hani wants now** (2026-12-25), and it replaces the earlier wish for new colours:

- **The colours and fonts of the original website**: Space Grotesk and Space Mono, blue `#0068C9` (dark theme `#5AB0FF`), tokens in `src/app/globals.css`.
- The interface redesigned completely, as a **journey through scrolling, animation and 3D**.
- The magnifier mouse pointer stays, with the way it turns into a button's border.
- As a prototype, not in the real website.
- Sites Hani named as inspiration: <https://two26.studio/>, <https://pixa-teq.com/>, <https://kiabai.me/>.

Three looks invented here were built and rejected, so do not build a fourth from imagination: start from real sites, and agree on the direction first. Not known yet: whether the broken-then-fixed story stays. The older round in `src/app/prototypes/opening/` is rejected too. Both routes return 404 in production, and nothing in the real site imports them.

**Hani asked whether the chosen version goes across the whole site.** Yes, once a version is chosen.

How to go on:

1. The research is done (2026-12-25). It recommends **"Follow the bug"**: one white 3D world on the blueprint grid; one thick blue line that the camera follows; a small 3D bug that runs ahead along it and is caught at Contact. Text stays normal HTML. No broken layout, no space theme (PixaTeq has it), no intro to click through. Values to start from: about 12 screens tall; normal browser scrolling; the camera stands still for 70% of the way between two stops and moves in the middle 30%, easing to its place in about 0.5 s; reduced motion and phones get a simple vertical page. Ideas taken: the line that draws itself (Two26), one companion object and one object per stop (PixaTeq), pressing an object to open a project (Kia Bai), the stops (about.senbuzy.com, whose code is open).
   **Hani chose Fly** (2026-12-25: "really awesome and great") and does not want later changes to spoil it. Two notes from Hani are already in the prototype: the line starts from the tail of the "y" in Fayed and runs back under the name like a signature, with the same height, depth and flat front as the letter where they meet (`line.ts`), and there is no "Turn motion off" button (the computer's own reduced-motion setting still gives the still page). Hani also asked how to show automation tests and things that are buggy and then fixed; suggested, not yet agreed: keep Fly as it is, build it into the real site first, then add those as a separate layer (one small fault on some of the 3D objects that is found, measured and fixed on arrival, and one automation run at the SauceDemo stop, clearly a demonstration). The text never breaks.
   The approved version is saved in Git with the tag `fly-approved`; `git show fly-approved` always leads back to it. The prototype: `src/app/prototypes/follow-the-bug/`, <http://localhost:3000/prototypes/follow-the-bug>, keys 1 to 3 or the arrows to switch, R to replay. The versions: **Fly** (the camera flies along the line, objects fit together on arrival, text cards scroll past), **Map** (the whole route first, then zoom from stop to stop, text in a fixed column) and **Side** (a cut-open landscape sliding sideways, text written on the ground). All use the published content, the original colours, fonts and magnifier. `engine.ts` runs all three, `views/` holds what differs, `models.ts` the object per stop. Below 900 px wide, the 3D stays in the top half and the text scrolls under it. Reduced motion gives a still page with pictures. Checked: every button, Chromium, Firefox and WebKit, axe in both themes, 60 frames a second on this computer. Not checked: a real phone, a slow computer. Its `lens.ts` is a copy of `magnifier-lens.ts` that can also enlarge the 3D scene.
   **Probable bug in the real site, found on the way:** the magnifier's lens copies an open `<dialog>`, and that copy takes the Escape key, so Escape should fail to close the dashboard's delete dialog after the mouse has moved. Shown on a bare page in all three browsers, not yet tried in the dashboard. The fix is in the prototype's `lens.ts` (`plain()`): copy dialogs as plain boxes.
2. The plan for building Fly into the real site is written: `docs/superpowers/plans/2026-12-25-phase-5b-fly.md`. **Hani approved it on 2026-12-25 and it is being built, one commit per task.** The faults and the automation run come after it, with a prototype and a plan of their own.
3. Build it on the `redesign` branch (Phase 5b in `plan.md`), update the tests, then delete the prototype folder. `/emil:choreograph` is the suggested skill for the moving parts.
4. Content lives in the database and is separate from the look, so nothing has to be entered again. Keep the dashboard working.
5. The colours and fonts in `CLAUDE.md` stay; its layout rules change with the redesign. The content rules stay.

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
