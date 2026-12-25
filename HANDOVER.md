# Handover

For the agent that takes over this project from the previous one. Read it first, then `CLAUDE.md` (architecture and rules), then `plan.md` (what each phase delivered and what is left). The user is Hani Fayed, a QA engineer; this is their portfolio site.

**Keep this file current.** Hani asked for it to always be up to date. Update "Where things stand" and "Next step" whenever a pull request merges, a decision is made, or work stops partway. Replace old text instead of adding a log; Git keeps the history. This repository is public: no secrets, no phone number, no location, no personal email address in here.

Last updated: 2026-12-25.

## Where things stand

- Phases 1 to 5 are merged into `main` (pull requests 1 to 6).
- **Phase 5b, the redesign, is built on the branch `redesign`.** An independent review found six problems, all fixed. Hani asked on 2026-12-25 to open the pull request; **merging still needs Hani's own word**. It follows `docs/superpowers/plans/2026-12-25-phase-5b-fly.md`, which Hani approved. Tasks 1 to 6 and 8 are done. Of task 7, removing the prototypes is left.
- Phase 6 (launch on Hostinger) is **on hold** at Hani's request until the redesign is merged. Nothing is deployed; the site only runs on Hani's computer.
- The repository is public. Hani asked whether it has to be; the answer given was no, with a recommendation to keep it public (a private repository on a free account loses the protection on `main`). Hani has not decided to change it.

## The redesign in short

Hani found the old site static and like a CV, and wanted a journey through scrolling, animation and 3D, in the original colours and fonts. Three rounds of prototypes were rejected or mixed (`src/app/prototypes/opening/`, and "Taken apart" in `src/app/prototypes/journey/`, which was never committed). From the fourth round Hani chose **Fly** ("really awesome and great") and does not want later changes to spoil it. The Git tag `fly-approved` is the approved version; the real home page was compared with it at every stop, in both themes and three window sizes, and differs by 0 to 1.3% of the pixels.

How it works is in `CLAUDE.md` ("Home page: the journey") and `README.md` ("The journey"). Decisions made while building are in `.superpowers/sdd/2026-12-25-phase-5b-fly/progress.md` (this computer only) and go into the final message to Hani.

## Next step

1. **Hani compares** the finished page (<http://localhost:3000>) with the prototype (<http://localhost:3000/prototypes/follow-the-bug>), and tries it on a real phone on the same Wi-Fi, at this computer's own address and port 3000 (`allowedDevOrigins` in `next.config.ts` lets it in; without that the 3D never starts there).
2. **Then clean up:** delete `src/app/prototypes/opening/` and `src/app/prototypes/follow-the-bug/`, remove `matter-js`, `@types/matter-js` and `motion` from `package.json`, and the Unbounded part of `THIRD_PARTY_NOTICES.md`. Ask Hani about `src/app/prototypes/journey/`: it is not in Git, so deleting it can't be undone.
3. **Merge** the pull request only when Hani says so and the checks are green. Do step 2 on the same branch first.
4. **Next idea, as its own prototype and plan:** faults on some 3D objects that are found, measured and fixed on arrival, and one automation run at the SauceDemo stop, clearly a demonstration. Suggested to Hani, not agreed yet. They are added per object in `models.ts`, so Fly itself stays as it is.
5. Then phase 6.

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
npx vitest run          # 86 tests
npx playwright test     # about 8 minutes
```

Then push, open the pull request and wait for CI. Commit messages and pull request descriptions end with the attribution line your own instructions give. For a phase, also run Lighthouse (mobile) on the home, contact and one project page; the target is 90 or more. Last result: home 95 to 97, contact and SauceDemo 100 for performance, 100 for the rest. Don't measure right after a build: the home page then scores about 80.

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

- **Magnifier cursor** (`magnifier-pointer.ts`, `magnifier-lens.ts`): the lens is a copy of the page in a closed shadow root, lined up on the element under the mouse, and kept in step by copying attribute and scroll changes. It is created on the first mouse move, and sits in the browser's top layer so dialogs don't cover it. Dialogs are copied as plain boxes, or the copy would take the Escape key. Over the 3D it is drawn from the canvas in the same frame.
- **Publishing** (`src/admin/content-changed.ts`): the cache is expired twice, and the dashboard never preloads public pages. Without both, the old page could stay online after a publish.
- **3D journey** (`src/components/journey/`): it is built piece by piece so the page keeps answering, and anything that goes wrong ends in the still version at the same stop. In a test browser without a graphics card each 3D page uses the whole processor, which is why its tests run alone, after the other browsers (`chromium-3d`). The plain name shown while the 3D loads is lined up with the 3D letters by a formula in `journey.css` that follows the camera in `fly.ts`.
- **Contact limit** (`contact-rate-limit.ts`): one atomic upsert. Reading the row first deadlocks when two new visitors write at once.
- **Page wipe** (`PageWipe.tsx`): it only starts when it is the outermost new element, and only for in-site links (`Link`, not `<a>`).

## Open items

- Small things the review found and that were left: the phone menu stays open after pressing the logo or "Contact me"; a menu link does nothing when that part has no published content; the contact form's button no longer dims while sending; a stop's text taller than the window would put its heading under the header (today's fits); "It got away" can stay on screen when a phone is rotated at that moment; an error while the 3D is being built does not free its memory; on small windows, tabbing backwards may put a focused link under the 3D (not confirmed).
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
