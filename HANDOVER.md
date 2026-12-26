# Handover

For whoever takes over this project, and their agent. Read this first, then `CLAUDE.md` (architecture and rules). **For the redesign, `docs/redesign-brief.md` comes next**: it holds the goal, what is fixed, what is open and how to get the site running. `plan.md` has the phases and what each delivered.

The site belongs to Hani Fayed, a QA engineer; it is their portfolio. From phase 5c on, a UI/UX designer works on it with their own agent. If you are that agent, the person you talk to is the designer, not Hani: decisions marked as Hani's still need Hani's answer, through the designer.

**Keep this file current.** Hani asked for it to always be up to date. Update "Where things stand" and "Next step" whenever a pull request merges, a decision is made, or work stops partway. Replace old text instead of adding a log; Git keeps the history. This repository is public: no secrets, no phone number, no location, no personal email address in here.

Last updated: 2026-12-26.

## Where things stand

- Phases 1 to 5b are merged into `main` (pull requests 1 to 7), and the checks on `main` are green. Phase 5b is the home page as a 3D journey, merged on 2026-12-26.
- **Phase 5c is a new redesign of the whole public site and its user experience**, on the branch `phase-5c`. The dashboard only changes its look to match; what it does stays, and improvements are welcome. Hani is handing it to a UI/UX designer. So far the branch only has updated documents: no direction is chosen and no code is changed.
- Phase 6 (launch on Hostinger) is **on hold** at Hani's request until the redesign is finished. Nothing is deployed; the site only runs locally.
- The repository is public. Hani asked whether it has to be; the answer given was no, with a recommendation to keep it public (a private repository on a free account loses the protection on `main`). Hani has not decided to change it.

## Next step

1. The designer gets the site running (steps in `docs/redesign-brief.md`). Fonts, magnifier cursor, bug, 3D name and reference sites are the designer's choice (Hani, 2026-12-26).
2. The designer compares two or three directions that differ in structure and picks one (Hani left this choice to the designer, 2026-12-26). Record the choice here.
3. Build it on `phase-5c`, then open one pull request to `main`. Hani reviews and merges.
4. Then phase 6.

## How the current design came about

Hani found the first site static and like a CV, and wanted a journey through scrolling, animation and 3D. Three rounds of prototypes were rejected or mixed. From the fourth, Hani chose "Fly", which is the home page today (commit `f092497` is the approved prototype; the tag `fly-approved` exists on Hani's computer only). After living with it, Hani found it "kinda boring, it's all same structure", and on 2026-12-26 decided to change the whole interface and keep the colours. **The earlier rule not to change Fly no longer applies.**

How it works is in `CLAUDE.md` ("Home page: the journey") and `README.md` ("The journey"). Hani's taste, and what was rejected, is in `docs/redesign-brief.md`.

## Decisions that are easy to undo by mistake

| Decision | Detail |
|---|---|
| No test results on the site | Storing and showing real Playwright runs was built in Phase 5, then removed. The code is in the history before commit `c4b16fa`. |
| Content | Only facts from Hani's CV. No invented numbers, clients or results. No phone number and no location on the site or in the repository. |
| Email | `info@hanifayed.me` everywhere on the site. |
| Careers Portal project | The company stays unnamed on the site. |
| CV | Real files are in `C:\dev\portfolio-assets` on Hani's computer, never committed. `Hani-Fayed-CV.pdf` is the current one, `Hani-Fayed-CV-previous.pdf` the old one. The PDF in `tests/data/seed-assets` must stay the small fake: a real CV was once found there and kept out of the commits. |
| Costs | Free tools and plans only. Ask before anything that costs money. |
| CI | One job, not split. It takes 6 to 11 minutes, and `main` requires that exact check name. |
| No online test copy | Decided 2026-12-25: the site stays local, then goes to Hostinger once. GitHub Pages, Vercel and Netlify were considered and dropped. GitHub Pages is still switched on in the repository settings, with nothing published. |
| Hosting | Never change an existing website, DNS record or mailbox without asking. Hani enters live settings in hPanel; never ask for secrets in the chat. |

## Working with Hani

The last four points only apply when you work on Hani's own computer.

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
npx next typegen && npx tsc --noEmit
npx vitest run          # 86 tests
npx playwright test     # about 8 minutes
```

Then push, open the pull request and wait for CI. Commit messages and pull request descriptions end with the attribution line your own instructions give. For a phase, also run Lighthouse (mobile) on the home, contact and one project page; the target is 90 or more. Last result: home 95 to 97, contact and SauceDemo 100 for performance, 100 for the rest. Don't measure right after a build: the home page then scores about 80.

When a test fails now and then, find out why from its trace before changing anything. Most of the "flaky" tests here turned out to be real bugs or races.

## Traps on Hani's computer (Windows)

- **Node:** version 24, at `C:\nvm4w\nodejs`. Some shells have an old PATH: `export PATH=/c/nvm4w/nodejs:$PATH`. The GitHub CLI is in `C:\Program Files\GitHub CLI`.
- **Capital C:** run from `C:\dev\…`. From `c:\dev\…` Vitest always fails with "Cannot read properties of undefined (reading 'config')".
- **Ports:** 3000 is Hani's dev server. 3100 and 3101 are the test servers. Playwright reuses whatever runs on them, including an old build, so make sure both are free after a code change. Stopping the npm process may leave its server running.
- **Git Bash** rewrites arguments such as `/projects/x` into Windows paths. Set `MSYS_NO_PATHCONV=1`.
- **Line endings:** files may be CRLF on disk; Git's warnings about it are harmless. There is no Prettier setup: don't run Prettier, it reflows whole files.
- **Services:** MariaDB (port 3307) and Mailpit (8025) run in Docker. `npm run dev:all` starts them, applies migrations and starts the site.
- **Caching:** a change made straight in the database does not show on the site until something is published from the dashboard or the dev server restarts.

## Parts that took the most work to get right

The magnifier, the 3D journey and the page wipe belong to the current look, so the redesign may replace them. Publishing and the contact limit stay.

- **Magnifier cursor** (`magnifier-pointer.ts`, `magnifier-lens.ts`): the lens is a copy of the page in a closed shadow root, lined up on the element under the mouse, and kept in step by copying attribute and scroll changes. It is created on the first mouse move, and sits in the browser's top layer so dialogs don't cover it. Dialogs are copied as plain boxes, or the copy would take the Escape key. Over the 3D it is drawn from the canvas in the same frame.
- **Publishing** (`src/admin/content-changed.ts`): the cache is expired twice, and the dashboard never preloads public pages. Without both, the old page could stay online after a publish.
- **3D journey** (`src/components/journey/`): it is built piece by piece so the page keeps answering, and anything that goes wrong ends in the still version at the same stop. In a test browser without a graphics card each 3D page uses the whole processor, which is why its tests run alone, after the other browsers (`chromium-3d`). The plain name shown while the 3D loads is lined up with the 3D letters by a formula in `journey.css` that follows the camera in `fly.ts`.
- **Contact limit** (`contact-rate-limit.ts`): one atomic upsert. Reading the row first deadlocks when two new visitors write at once.
- **Page wipe** (`PageWipe.tsx`): it only starts when it is the outermost new element, and only for in-site links (`Link`, not `<a>`).

## Open items

- Small things the review of the current home page found and that were left (they go away if the redesign replaces those parts): the phone menu stays open after pressing the logo or "Contact me"; a menu link does nothing when that part has no published content; the contact form's button no longer dims while sending; a stop's text taller than the window would put its heading under the header (today's fits); "It got away" can stay on screen when a phone is rotated at that moment; an error while the 3D is being built does not free its memory; on small windows, tabbing backwards may put a focused link under the 3D (not confirmed).
- The Careers Portal project's "What I found" text is empty, because the CV doesn't say. Hani can add it in the dashboard.
- The login form says "Email or password is incorrect" for any server error.
- `npm audit` reports an old esbuild that only the database tooling uses.
- Before launch: Better Auth needs its trusted proxy settings on Hostinger, or the login limit won't see real visitor addresses. The same goes for the contact form's limit (`src/lib/client-ip.ts`). The full launch list is in `plan.md`, Phase 6.

## Where to find more

- `CLAUDE.md`: architecture, commands, test setup, content rules. `README.md`: setup and how each part works.
- `docs/redesign-brief.md`: the redesign, phase 5c.
- `docs/superpowers/specs/2026-12-23-portfolio-design.md`: the original design. Its look and its test results part no longer apply.
- `docs/superpowers/plans/`: one plan per phase.
- `.superpowers/sdd/<plan>/progress.md`: decisions and evidence per task. On Hani's computer only, not in Git.
- Design canvas of the first look, from before the 3D journey (private to Hani; ask for access): <https://claude.ai/artifact/4PNTw12SUPcebamWbKmhVU>
