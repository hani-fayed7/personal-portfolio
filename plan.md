# Portfolio plan

The working plan for [hanifayed.me](https://hanifayed.me): what is done, what comes next, and the standards every change follows. Last updated 26 Dec 2026.

Related documents:
- Design decisions: `docs/superpowers/specs/2026-12-23-portfolio-design.md`
- Step-by-step plan for each phase: `docs/superpowers/plans/`
- The redesign (phase 5c): `docs/redesign-brief.md`
- Setup and commands: `README.md`

---

## 1. Where things stand

| Phase | What it covers | Status |
|---|---|---|
| 1. Foundation | Project setup, database, login, CV content as starting data, first tests, CI | Done, merged (PR #1) |
| 2. Public site | All pages, both themes, phone layout, contact form | Done, merged (PR #2) |
| 3. Admin dashboard | Editing all content, drafts, preview, publishing, files, messages | Done, merged (PR #3) |
| 4. Animations | Home opening, magnifier and bugs, timeline, skills, transitions | Done, merged (PR #4) |
| 4b. Creative pass | Bug hunt on the whole page, magnifier cursor, 3D window, page transitions, logo and icon in the dashboard | Done, merged (PR #5) |
| 5. Polish | Security headers, link previews, error states, accessibility, performance, SEO | Done, merged (PR #6) |
| 5b. Redesign | New UI/UX, design and look | Hani chose "Fly", a 3D scroll journey (commit `f092497`). [Plan](docs/superpowers/plans/2026-12-25-phase-5b-fly.md) merged as pull request 7 on 26 Dec 2026 |
| 5c. New redesign | A new interface and experience for the whole public site; the colours stay | Handed to a UI/UX designer, on the branch `phase-ui/ux`. [Brief](docs/redesign-brief.md). The previous design is kept complete at `/fly`; `/` is a bare page with the content. References reviewed. The first prototype, `/prototypes/two-views`, was rejected by the designer; the second, `/prototypes/fix-it` (the site arrives broken and adding skills fixes it), is the direction the designer chose on 2026-12-28. It now covers the whole site in both ways in. The designer has tried it four times and asked for changes each time; they are made. Since the fourth round (2026-12-29) every skill is added at one terminal that the visitor can also type at, the experience is a line of time, a large mascot on the first screen has Hani's picture under it, a scan follows the regression's checks, and there is a section for education and languages and a contact form. The designer has still to judge the fourth round and to say when it is built into the real site; Hani has still to check the wording, which part of testing each skill is said to play, and two uses of the status colours (`HANDOVER.md`) |
| 6. Launch on Hostinger | Test deployment, live database and uploads, domain, nightly check | On hold until the redesign is done, and only after you approve the local version |

---

## 2. Done on 23 Dec 2026

**Setup**
- Moved the project out of the work OneDrive to `C:\dev\personal-portfolio`. The CV and photos are in `C:\dev\portfolio-assets` and never committed.
- Installed the GitHub CLI, Node 24 (through nvm for Windows) and Docker. The local database is MariaDB 11.8, the same database Hostinger uses.
- Chose visual direction **D · Blueprint** out of five options (A to E).
- Turned on protection for `main`: a merge needs a pull request with the full test suite passing.

**Phase 1: Foundation (merged)**
- Next.js 16, TypeScript, Tailwind. MariaDB and Mailpit run in Docker.
- `npm run setup` creates the local settings with random passwords; `npm run dev:all` starts everything.
- Settings are checked when the server starts, and a missing one is named.
- Admin login with Better Auth: one account, public sign-up off, 5 attempts a minute, password reset by email.
- Your CV loaded as starting data.
- Playwright tests on three browsers, Vitest unit tests, and GitHub Actions running them.

**Phase 2: Public site (merged)**
- Home page: opening, About, Experience timeline, Skills, Projects, Tests section.
- A page per project, the contact page, a 404 page, titles, the sitemap and `robots.txt`.
- Light and dark themes; works at 360 px.
- Contact form with a hidden bot trap, 5 messages an hour per visitor, and messages saved to the database.
- Review changes you asked for:
  - the header stays at the top
  - the logo reads "HF"
  - skills redesigned with tool logos and links to each tool's site
  - icons for email, LinkedIn and GitHub
  - your location removed
  - all projects use the same heading size
  - Jam's real logo

**Phase 3: Admin dashboard (PR #3, tests passing on GitHub)**
- Edit Home and About, experience, projects, skills, certifications, education and languages.
- Save a draft, preview it, publish, unpublish. Each item shows its status.
- Files: replace or remove the CV; project images with descriptions.
- Messages: read, mark read or unread, reply by email, delete.
- A test runs page, empty until Phase 5.
- Every page and action checks your session on the server, and deleting always asks first.

---

## 3. Feedback round on Phase 3 (done, waiting for your review)

| Your request | What was done |
|---|---|
| Modern forms, including the contact form | Shared button and field styles, a contact form panel with name and email side by side and a character count, a drop zone for uploads, and Save draft and Publish fixed at the bottom of the screen |
| Hover on every button (Files, Messages, everywhere) | Every button and link changes on hover and shows a focus ring |
| Header hides when scrolling down, shows when scrolling up | Done. It stays visible while you're using it with the keyboard or the phone menu is open |
| Project images only inside each project | Done |
| Drag and drop instead of arrows | Every dashboard list, with mouse, touch or keyboard (Space, arrow keys, Space) |
| Reorder project images | Same drag and drop, in a grid |
| Upload images on Files and use them in projects | An image library on Files. Each project's Images section, now above its form, can add from the library or upload new |
| A logo for a new skill | Pick any built-in logo, or upload your own (PNG, JPEG or WebP) |
| Certifications as a carousel | A swipeable carousel with Previous and Next buttons and no auto-play. Each certification can have an image and a link |
| Skills grouped (programming, tools, and so on) | The dashboard's Skills page is grouped like the site, with drag and drop within each group |
| Theme button in the dashboard | Done. It shares the choice with the site |
| "Yes, delete" unreadable until hovered | Fixed (conflicting colours); the dialog now has a contrast check |
| Make the featured project clearly featured | It comes first, in a tinted panel with a "Featured project" label, tool tags and "Read the case study" |
| "Projects" instead of "Work" everywhere | Menu, section heading, the `/#projects` address, "View my projects" and "All projects" |

New documents: `plan.md` (this file), `walkthrough.md` (a code tour for another agent) and `CLAUDE.md` (short reference for Claude Code).

After this round: run every test, update PR #3, and you review and merge.

---

## 4. Next phases

### Phase 4: Animations (built, PR #4)

Each piece respects "reduce motion" on your device (a still version) and loads only where it's used.

- **Home opening:** thin corner brackets snap onto the role, name, intro and buttons one by one. Each gets a `[✓]` and then fades. About 2 seconds, first visit only, never in the way.
- **Bugs and magnifier:**
  - about 25 faint bugs on desktop and 10 on phones, drifting behind the opening and avoiding the text and buttons
  - with a mouse, the cursor becomes a magnifier over empty space, showing bugs enlarged and clear; over text and buttons the normal cursor returns
  - clicking or tapping a bug counts it ("2 of 5 bugs found"), and the fifth shows a short message
  - paused off screen and in hidden tabs, hidden from screen readers, and loaded only on the home page
- **Experience:** a line draws down the timeline as you scroll, and each job's marker fills with a check when the line reaches it. The text is always readable.
- **Skills:** hovering, focusing or tapping a skill highlights the jobs and projects where you used it, dims the rest, and a line says where. The skill name is the highlight button; a small icon next to it links to the tool's website.
- **Projects:** the title morphs from the list into its page (View Transitions, in browsers that support them).
- **SauceDemo page:** the 64 squares fill in one by one, captioned as an illustration.
- **Contact:** the success check draws in.
- **Theme switch:** the new theme spreads in a circle from the button.
- **Lighthouse (local, mobile):** 100 on performance, accessibility, best practices and SEO for the home, SauceDemo and contact pages.
- **Moved to Phase 5:** the Tests section animation, because it needs real results.
- **Known issue for Phase 5:** one WebKit test (skill highlight on hover) fails about once per full run under load and passes on its own (still open; see Phase 5).

### Phase 5: Tests section and polish

- **Tests section animation:** the checks tick through in order, then settle on the last real run.
- **Real results on the site:**
  - a Playwright reporter sends each run's summary to a secured endpoint (shared secret)
  - the Tests section shows each check in plain English, its result, the browsers, the run time, the environment (local, CI or live) and a link to the run
  - failures are shown honestly, missing results are said plainly, and there is never a hard-coded pass
- **Accessibility:** WCAG 2.2 AA throughout; axe already runs on every page.
- **Lighthouse:** 90 or more on mobile for performance, accessibility, best practices and SEO.
- **Social preview image** for link previews.
- **Security headers:** CSP, `frame-ancestors` and others.
- **States:** helpful empty, loading and error screens everywhere. Check that cached pages still load when the database is down.
- **CI speed:** the full suite takes about 20 minutes on GitHub with two workers; split or parallelise it.

**Done in phase 5:**
- **Removed:** the Tests section, the results endpoint, the reporter, the dashboard's Test runs page and their two database tables. They were built in this phase, then taken out at Hani's request. A more interactive or animated version may come later, without real-time results.
- **Security headers:** CSP without nonces (pages are prerendered), `frame-ancestors 'none'`, nosniff, referrer and permissions policies, COOP; HSTS over https.
- **Link previews:** a blueprint-style picture for the site and each project.
- **States:** decorative parts fail quietly; error screens offer a way back; with the database down, pages load from the cache and the CV, icon and dashboard say what is unavailable (tested against a second server).
- **Bugs found and fixed:** pages could keep old content after a publish (a build overlapping the publish, set off by the dashboard preloading the site); messages from two new visitors at once could fail (a database deadlock in the hourly limit).
- **Lighthouse (local, mobile):** home 100 / 100 / 100 / 100, contact 96 / 100 / 100 / 100, SauceDemo 99 / 100 / 100 / 100.
- **CI speed:** not split. Runs take 6 to 10 minutes now, and splitting would change the required check.
- **Still open:** the occasional WebKit hover failure (needs a failing trace).

### Phase 5b: Redesign

- The home page is now the 3D journey you chose ("Fly"), made from the content in your dashboard. Jobs and projects have a "3D object" field there.
- Projects and jobs open in a sheet over the journey. The contact, project and not-found pages got the same look.
- Reduced motion, no 3D or a very slow computer gives a still page with the same content.
- **Lighthouse (local, mobile):** home 97 / 100 / 100 / 100, contact and SauceDemo 100 on all four. 60 frames a second, also with the processor slowed four times.
- The prototypes are deleted. The approved one stays in the Git history as commit `f092497`.
- Merged as pull request 7 on 26 Dec 2026. Not yet tried on a real phone.
- **Afterwards, as a separate plan:** faults that are found and fixed on the 3D objects, and an automation run at SauceDemo.

### Phase 5c: New redesign

- The whole public interface changes, with animation, 3D and the feel of a journey. The colours stay. The dashboard takes on the new look and keeps everything it does; improvements are welcome. The reason: after the opening, every stop of the current journey has the same structure.
- A UI/UX designer does this work on the branch `phase-ui/ux`. The goal, what is fixed and what is up to the designer are in `docs/redesign-brief.md`.
- The designer picks the direction. You review the result and merge the pull request.

### Phase 6: Launch on Hostinger (only after you approve the local version)

- Check Hostinger's current limits on the Business plan: Node versions, MariaDB version, memory and processes.
- Deploy a small test page to a temporary address first. Check that settings, caching, the database connection and migrations work.
- **Uploads:** upload a test file, redeploy, and confirm it's still there. If no folder survives a redeploy, store files in the database.
- **Build memory:** if the build runs out of memory on Hostinger, build on GitHub instead (ask you first).
- **Database at build time:** the build reads the database to prerender pages, so it must be reachable from where the site is built.
- **Login limit:** set Better Auth's trusted proxy settings so it sees real visitor addresses.
- **Your part:** enter the live settings in hPanel yourself, with different secrets from local. Create the admin account on the live database.
- **Domain:** connect `hanifayed.me` (confirm with you first). Check DNS and the `info@hanifayed.me` mailbox, and change nothing existing without asking.
- **Nightly check:** a read-only check against the live site, including a small database health query, plus a manual "Run workflow" button.
- Document backups and restoring in the README.

---

## 5. Open questions and backlog

- **Careers Portal "What I found"** is empty, because the CV doesn't say what was found. Add it in the dashboard, or send me the text.
- **Hostinger database version:** confirm with `SELECT VERSION();` once the database exists.
- **Deferred:**
  - the login form shows "Email or password is incorrect" for any server error
  - `npm audit` flags an old esbuild used only by database tooling

---

## 6. Brand and identity standards

> **During phase 5c:** Colours, Voice and copy, and Content rules still apply. Identity, Typography, Layout, and Logos and icons describe the current look and may change with the redesign. Update this section once the new direction is chosen.

### Identity

**Direction D · Blueprint:** precise and modern, like a technical drawing, with a bit of play in the home opening. The site should read as a QA engineer's work: checked, measured, honest.

Motifs, each used only where it means something:
- **The measuring grid:** a faint 32 px grid, only behind the home opening.
- **Corner brackets and `[✓]`:** they "inspect" elements. Used in the home opening animation (Phase 4).
- **The 64 squares:** the SauceDemo suite, one square per test.
- **Bugs:** small, friendly bug particles in the opening game (Phase 4).

### Colours

| Token | Light | Dark | Used for |
|---|---|---|---|
| `paper` | `#FFFFFF` | `#0A0F18` | Page background |
| `ink` | `#0A1220` | `#E6ECF5` | Main text, primary buttons |
| `ink-2` | `#2A3344` | `#C3CBD8` | Body text, secondary text |
| `muted` | `#566174` | `#97A3B6` | Hints, dates, captions |
| `grid` | `#EAEEF4` | `#1A2230` | Rules, dividers, the measuring grid, hover backgrounds |
| `accent` | `#0068C9` | `#5AB0FF` | The one accent: links, focus rings, hover, highlights |
| `pass` | `#13854A` | `#3CCF7E` | **Only** real passing test results |
| `warn` | `#B76E00` | `#F0A83A` | **Only** flaky or skipped test results |
| `fail` | `#C8322B` | `#FF6B63` | **Only** failed tests, form errors and destructive actions |

Rules:
- One accent colour. Green, amber and red are reserved for real test statuses (red also marks errors and Delete).
- Light is the default theme; dark is chosen with the button and remembered.
- Text contrast is at least 4.5:1 in both themes.
- Never: purple gradients, glass cards, a dark "hacker" look, fake terminals.

### Typography

| Typeface | Role |
|---|---|
| **Space Grotesk** (400, 500, 700) | Everything: name, headings, body, buttons |
| **Space Mono** (400, 700) | Data only: dates, counts, tool lists, test names and run times, the "HF" logo |

- **The name** is set very large, tight (about −0.05 em) and bold.
- **Section headings:** 36 to 48 px, bold.
- **Body text:** 18 to 24 px, with lines under about 80 characters.
- **Sentence case** everywhere; no all-caps labels.
- Fonts are bundled with the site, so visitors' browsers never contact Google.

### Layout

- Left-aligned, 12-column grid, maximum width about 1150 px, plenty of space.
- Structure carries information: rules between sections, a ruled timeline, ruled lists.
- No grid of identical rounded cards, no skill percentage bars, and no eyebrow labels above every heading.
- Works from 360 px phones to large desktops, with nothing scrolling sideways.

### Controls

- One button family:
  - **primary:** ink, turning blue on hover
  - **secondary:** outlined
  - **danger:** red outline, filled red on hover
- Every button and link changes on hover, shows a blue focus ring for keyboard users, and is at least 44 px tall.
- Fields have soft borders, a blue ring on focus, red borders with an icon and message on errors, and hints under the label.
- Defined once, in `src/components/ui/styles.ts`.

### Logos and icons

- Tool logos are drawn in one colour (the text colour, blue on hover). They come from Simple Icons, Devicon and Jam's site, with licences in `THIRD_PARTY_NOTICES.md`.
- Other icons are simple line icons drawn in code. No emoji.

### Voice and copy

- Plain, clear English in the first person ("I test web, mobile and API products…").
- No buzzwords: never "results-driven" or "passionate".
- Buttons say exactly what happens ("Send message", "Save draft", "Publish"), and the confirmation uses the same word ("Published.").
- Errors say what went wrong and how to fix it, without apologising. Empty states invite the next step.
- No middle-dot strings like "A · B · C", and no arrows added to link text.

### Content rules

- Never invent facts, numbers, testimonials, clients or test results. The source is your CV.
- **Email:** `info@hanifayed.me` everywhere on the site (not the Outlook address).
- **Phone number:** never on a page or in the repo. The downloadable CV includes it, which was your decision.
- **Location:** none on the site. "Beirut Arab University" stays as the school's name.
- **Employers:** nothing confidential, and the healthcare company stays unnamed.
- **Images:** every image has a description (alt text).

---

## 7. Quality standards

- **Accessibility:**
  - WCAG 2.2 AA
  - full keyboard use and a visible focus ring
  - a skip link
  - every form error tied to its field
  - every page checked with axe in both themes
- **Motion:** respect "reduce motion"; nothing important hidden behind an animation.
- **Performance:** Lighthouse 90+ on mobile, and 60 fps animations on a mid-range phone.
- **Security:**
  - every admin page and action checks the session on the server
  - public pages read only published content
  - uploads are checked by their contents and capped at 5 MB
  - secrets live only in environment variables
- **Caching:** public pages are cached and update as soon as you publish.
- **Honesty:** test results are real, failures are shown, and a missing result is said plainly.

## 8. How the work is done

- **Phases:** one branch and one pull request per phase; you review and merge.
- **Tests first:** each change starts with a test that fails, then the code that makes it pass.
- **Test structure:** Playwright page objects, test data in JSON, and three browsers. Dashboard tests that change content run on their own, one at a time.
- **Main is protected:** a merge needs the "Full suite (Chromium, Firefox, WebKit)" check to pass on an up-to-date branch.
- **Free tools only:** ask you before adding anything that costs money.
- **Local first:** nothing is deployed until you approve the local version.
