# Redesign brief (phase 5c)

For the UI/UX designer who takes over the redesign, and for their coding agent. It says what Hani wants, what is fixed, what is open, and how to work in this repository. Written 2026-12-26.

Hani Fayed is a QA engineer. This is their personal portfolio, and Hani decides what goes live.

## The goal

A completely new interface and user experience for the public site, with a dashboard that matches it. Hani's own words:

> "I want to change the UI entirely, but I want to keep the colours. I want it to include animations, 3D and the concept of a journey feel for the user, without making it boring."

**Success is a visitor who contacts Hani**, through the contact form or by email. Visitors are recruiters who skim, QA leads who read closely, and freelance clients. No group comes first. They arrive on a laptop or a phone.

## What is wrong with the current site

The home page is a scroll journey in 3D: a blue line starts at the "y" of Hani's name and passes 12 more stops to Contact, with a small bug running ahead. The opening works. After it, every stop is built the same way: a white text card on one side, an object on the other, sides alternating, and the same camera move between them. Hani's verdict: "kinda boring, it's all same structure".

More polish on that pattern will not solve it. The structure has to vary, and so does what the visitor does along the way.

## What is fixed

**Look**
- **Colours.** Blue `#0068C9` on white, and `#5AB0FF` on near-black in the dark theme. All tokens are at the top of `src/app/globals.css`. Green, amber and red are kept for statuses and errors.
- Both themes stay, with light as the default.

**Experience**
- Animation, 3D and the feeling of a journey.
- The visitor controls the scroll: no locked scrolling, and the menu reaches every part directly.
- Hani's name, role and a way to make contact are easy to find at any moment.
- People who ask their device for reduced motion get a complete, still version. There is no "Turn motion off" button; Hani had it removed.
- Contact, project pages and the CV download keep working, on phones too.

**Content**
- Everything shown is true and comes from Hani's CV. No invented numbers, clients, testimonials or test results. An animation about testing must not look like a real result.
- No phone number, no location, and no name for the healthcare company in the Careers Portal project. This repository is public, so the same goes for code, commits and pull requests.
- The site's email is `info@hanifayed.me`.
- Plain English, sentence case, no all-caps labels, no "results-driven" or "passionate".

**Limits**
- Free tools, fonts and assets only, with licences that allow this use (listed in `THIRD_PARTY_NOTICES.md`). Ask Hani before anything that costs money.
- Fonts, 3D models, images and scripts are served by the site itself. The security policy blocks everything else.

## What is open

Everything else on the public site: layout, page structure, navigation, type, the 3D world, how the journey works, transitions, and the look of the contact and project pages. The current 3D code can be reused, changed or deleted.

## What Hani has left to the designer

Answered by Hani on 2026-12-26:

- **The design direction:** the designer picks it. Hani sees the result in the pull request and decides whether it is merged.
- **Fonts, magnifier cursor, small bug, and the 3D name with the blue line:** keep, change or drop them, as the new design needs. Hani liked them in earlier rounds, but none of them is required.
- **References:** the designer chooses them. Hani and the designer have already talked about this. The sites below are background, not a list to follow.

## The dashboard

The dashboard at `/admin` changes its look only to match the new theme. Everything it can do today stays. Improvements to how it works are welcome, as long as nothing is lost: drafts, preview, publishing, files, messages and the login.

## What we know about Hani's taste

**Likes:** movement and interaction, 3D, light and calm, precise and modern, "creative, but not too much". A magnifier that is small, bugs that are small.

**Sites Hani named as inspiration:** [two26.studio](https://two26.studio/), [pixa-teq.com](https://pixa-teq.com/), [kiabai.me](https://kiabai.me/), [omar-fayed.me](https://omar-fayed.me), and the galleries [awwwards.com](https://www.awwwards.com/) and [motionsites.ai](https://motionsites.ai/).

**Already rejected:**
- anything static that reads like a CV
- yellow and black; sage green with a serif; indigo with rainbow colours; pale grey with orange
- "Taken apart", a page whose pieces come apart and go back together
- large bugs, explanatory hint text and clutter

**Ideas Hani liked that were never built:** things on the page that start broken and get fixed by the visitor's scrolling, and an automation test shown as an animation that the visitor can start.

## How to work

1. **Choose the direction before building.** The designer decides; Hani doesn't need to approve it first. Compare two or three directions that differ in structure, not only in style.
2. **Prototype apart from the real pages,** for example under `src/app/prototypes/`. Remove it once a direction is chosen.
3. **Build on the branch `phase-ui/ux`,** in small commits. `main` stays as the working version.
4. **Open one pull request from `phase-ui/ux` to `main`** when it is ready. The automatic checks must be green. **Only Hani merges**, even if GitHub lets you.
5. **Keep `HANDOVER.md` current:** what is decided, what is built, what is next.

Nothing is online yet. The launch comes after the redesign, so don't deploy the site, not even a test copy, without asking Hani.

## Getting it running

You need Node.js 24, Docker Desktop (running) and Git.

```bash
git clone https://github.com/hani-fayed7/personal-portfolio.git
cd personal-portfolio
git switch phase-ui/ux
npm install
npm run setup          # creates local settings with random passwords
```

Hani's real CV and photos are not in the repository. To load small stand-ins, open `.env.local` and set `SEED_ASSETS_DIR` to the full path of `tests/data/seed-assets`, with forward slashes. Then:

```bash
npm run dev:all        # database, test inbox and the site on http://localhost:3000
```

And in a second terminal:

```bash
npm run db:seed        # the real text from the CV, with the stand-in files
npm run admin:create   # your own local login for http://localhost:3000/admin
```

Ask Hani directly for the real portrait if the design needs it, and don't commit it. Your database is your own: nothing you change in it reaches Hani's.

In Windows PowerShell, use `npm.cmd` and `npx.cmd` if `npm` is blocked.

## For the coding agent

Read `HANDOVER.md`, then `CLAUDE.md`, then this file again. `CLAUDE.md` holds the architecture, commands and test setup. Next.js 16 differs from older versions; its own documentation is in `node_modules/next/dist/docs/`.

**What the design has to work with**
- All text, jobs, skills, projects and images come from the database and Hani edits them in the dashboard. The design must cope with a longer name, one more job, or a missing image. Read content only through `src/content/public.ts`.
- Text is server-rendered HTML that can be read before scripts load. 3D and decoration are layers on top, hidden from screen readers.
- Next keeps pages mounted but hidden after someone leaves them. Undo every timer, listener, style and dialog in the effect's cleanup, or it leaks into the next page.
- The content security policy is in `next.config.ts`. Don't loosen it for a design asset.

**Where the current look lives**

| Part | Files |
|---|---|
| Home page | `src/app/fly/page.tsx`, `src/components/journey/` |
| Contact and project pages | `src/app/fly/(pages)/`, `src/components/contact/`, `src/components/project/` |
| Header, footer, cursor, page transitions | `src/components/site/` |
| Colours, fonts, buttons and fields | `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/styles.ts` |
| Pictures for the still version | `public/journey`, made by `npm run journey:pictures` |

The dashboard shares the colour tokens, the button and field styles, and the magnifier. Check it after changing any of them. Each job and project also has a "3D object" setting there (`stopObjects` in `src/content/schemas.ts`, `objectField` in `src/admin/registry.ts`). If the new design has no use for it, remove it from both places.

**Tests**
- Some tests describe the current look and will need replacing: `journey*.spec.ts`, `still.spec.ts`, `magnifier.spec.ts`, `page-wipe.spec.ts`, `transitions.spec.ts`, parts of `home.spec.ts` and `navigation.spec.ts`, and `tests/unit/journey-*.test.ts`. Before deleting one, see what it protects (keyboard use, reduced motion, Back closing a panel, no 3D available) and test that in the new design.
- The rest describe behaviour that must survive: accessibility, contact, project pages, themes, phone width, search engine data, security headers, the database being down, and the whole dashboard. If one of these fails, fix the design, not the test.
- Never use Hani's real files in tests.

**Ready means**
- `npm run lint`, `npx next typegen`, `npx tsc --noEmit`, `npm run test:unit` and `npm run test:e2e` all pass.
- WCAG 2.2 AA in both themes: keyboard, screen reader, contrast, reduced motion.
- Works from 360 px phones to large desktops, and has been tried on a real phone. The current site has not been.
- Lighthouse on mobile is 90 or more in all four categories. The current home page scores 95 to 97 for performance and 100 for the rest.
- `HANDOVER.md`, `CLAUDE.md`, `PRODUCT.md`, `README.md` and `plan.md` describe the new site, not the old one.

To see the current home page as Hani first approved it, look at commit `f092497` ("Fly" in the older documents).
