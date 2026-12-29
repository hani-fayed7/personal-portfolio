# Handover

For whoever takes over this project, and their agent. Read this first, then `CLAUDE.md` (architecture and rules). **For the redesign, `docs/redesign-brief.md` comes next**: it holds the goal, what is fixed, what is open and how to get the site running. `plan.md` has the phases and what each delivered.

The site belongs to Hani Fayed, a QA engineer; it is their portfolio. From phase 5c on, a UI/UX designer works on it with their own agent. If you are that agent, the person you talk to is the designer, not Hani: decisions marked as Hani's still need Hani's answer, through the designer.

**Keep this file current.** Hani asked for it to always be up to date. Update "Where things stand" and "Next step" whenever a pull request merges, a decision is made, or work stops partway. Replace old text instead of adding a log; Git keeps the history. This repository is public: no secrets, no phone number, no location, no personal email address in here.

Last updated: 2026-12-29.

## Where things stand

- Phases 1 to 5b are merged into `main` (pull requests 1 to 7), and the checks on `main` were green after them. Phase 5b is the home page as a 3D journey, merged on 2026-12-26. Pull request 8, a fix for the first setup on a Mac, was merged on 2026-12-29 (see the end of "Next step").
- **Phase 5c is a new redesign of the whole public site and its user experience**, on the branch `phase-ui/ux` (the designer renamed it from `phase-5c` on 2026-12-29; commit messages before that use the old name). The dashboard only changes its look to match; what it does stays, and improvements are welcome. Hani has handed it to a UI/UX designer, who picks the direction. On 2026-12-28 the designer asked for a fresh start without deleting anything: the previous design is complete under `/fly`, and `/` is a bare page with the published content.
- **Two prototypes exist, apart from the real pages.** The first, `/prototypes/two-views` (2026-12-28), tells a whole story: eight steps of a bug's life, and the site shown fixed afterwards. **The designer rejected it on 2026-12-28, both the look and the idea of the bug** (see "The designer's verdict" below). It is kept, but is not the design and should not be built on.
- **The second, `/prototypes/fix-it` (2026-12-28), is the direction**: see "The prototype: fix it" below. The site itself arrives broken, and adding skills fixes it. **The designer approved this direction on 2026-12-28** ("yes i liked the new direction") after judging the opening and one screen. The prototype was then extended to the whole site, in both ways in. The designer has tried it four times and asked for changes each time (listed below under "What the designer decided"); all are made. **The designer has not yet judged the fourth round of changes (finished on 2026-12-29), and has not said the prototype is ready to be built into the site.**
- `/prototypes/mascot` (2026-12-29) is not a third design: it shows the mascot of `fix-it` by itself, every outfit and every move, on the dark page and the light one, for judging the figure.
- **The fresh start and both prototypes are committed and pushed to `phase-ui/ux`** (2026-12-29, when the designer asked for it): one commit for the fresh start, one for each prototype, one for the documents, then a merge of `main`. No pull request is open for `phase-ui/ux`. A push to this branch does not start the automated checks: they run on a pull request, on a push to `main`, or when started by hand. **The Playwright suites have not been run since the fresh start**, though their tests were changed for the new addresses; run them before the pull request.
- **Commit finished work every time, and push every commit.** The designer asked for both on 2026-12-29, so neither needs asking again. This is for the branch `phase-ui/ux`: opening the pull request waits until the redesign is ready, and only Hani merges into `main`.
- Phase 6 (launch on Hostinger) is **on hold** at Hani's request until the redesign is finished. Nothing is deployed; the site only runs locally.
- The repository is public. Hani asked whether it has to be; the answer given was no, with a recommendation to keep it public (a private repository on a free account loses the protection on `main`). Hani has not decided to change it.

## Next step

1. **The designer judges `/prototypes/fix-it` again** after the fourth round of changes, asked for on 2026-12-29 (below, under "What the designer decided"). **Theirs to confirm, because they were chosen for them:** the list under "Chosen without asking in the fourth round". **Hani's:** all wording; which part of testing each skill is said to play (`FLOW` in `FixIt.tsx`); whether the scan may be green and the bug red (the brief keeps those colours for statuses); the jobs in the order of time; and a real portrait, uploaded through the dashboard. Wait for the designer's verdict before building any of it into the real site. If something is wrong, ask what exactly before changing it, and change as little of the look as the fault needs: the projects' display was once rearranged to fix an overlap, and the designer asked for the earlier display back. Still open besides: a finished mascot, the small signs drawn for the practices, real pictures for certificates and projects, and a menu for phones.
2. The direction is chosen (Hani left this choice to the designer, 2026-12-26; the designer chose "fix it" on 2026-12-28). Once the designer is content with the prototype, build it into the real site on `phase-ui/ux`: `/` and its contact and project pages, with tests, the still version and the dashboard's look to match. The dashboard is not changed before that.
3. Then open one pull request to `main`. Hani reviews and merges.
   Before launch, replace the redirects in `next.config.ts`, the slug check in `src/proxy.ts` and the addresses in `sitemap.ts`, and decide whether `/fly` stays public.
4. Then phase 6.

- Pull request 8, which Hani merged on 2026-12-29, makes the test database script executable; without it the first `npm run dev:all` fails on a Mac. `phase-ui/ux` has it: `main` was merged into `phase-ui/ux` the same day, when the designer agreed to it, and the branch was level with `main` then. `main` accepts only a branch that is up to date, so if `main` moves again, merge it into `phase-ui/ux` before the pull request.

### The prototype: fix it (the whole site; last changed 2026-12-29)

Open `/prototypes/fix-it`. It is kept out of search engines, shows the published content, and adds no package. The files are `src/app/prototypes/fix-it/page.tsx` and `src/components/prototypes/fix-it/`. `?way=broken` opens the broken site.

**What the designer decided (2026-12-28 and 29):**

- The visitor still gets two choices at the start, and both experiences stay: the site that works, and the broken one.
- What is broken is the site itself, not one planted bug. The designer is open to more ideas here.
- Skills solve it: adding a skill fixes something.
- The two choices are two openings in 3D: a dark space with two glowing openings; the visitor moves toward one and scrolls into it.
- After seeing the opening and one screen: **"yes i liked the new direction"**. Of the three ways a skill can arrive (from a tray, as an ability the mascot gains, installed in a console): **"mix for now"**.
- The agreed way of working: agree the idea in a few lines, build one screen at finished quality, and let the designer judge it before more is built.
- After trying the whole prototype (2026-12-28), four requests, all made since:
  - The projects section lagged while the mascot added skills, and then seemed stuck until the section was left. It must run smoothly.
  - The mascot: "don't always wave the hand as a throw", "the mascot can move", "it's always looking to the right, it does not follow the cursor", "if i hover over him, he should take the magnifier".
  - "add the logos of the skills in the pills thrown", and among all the skills, "when we hover over one, it should morph into its respective logo".
  - "remove the cadre on the things we hover over, don't change the cursor to contain the things we can press": the pointer stays a magnifier everywhere on the new design.
- After trying it again (2026-12-28), a second list. Made since:
  - The mascot "should be more enhanced to look like hani more"; it raised its head too high with the pointer at the top of the page; and "on inactivity let it try to go and catch the cursor, by flying with a jetpack, climbing a ladder, be creative".
  - "i want to see more the prompt way of adding skills", and "in the playwright part, i like how the tag go to each one when checking not only checking the cmd".
  - "i liked the animations of the experience section but we need to be consistent, don't over use many transitions and entrance animations in the same section".
  - "lets make the regression testing more interactive not just by text and scrolling".
  - Faults: the page kept the other way's colours for a moment after switching between the two ways; the row of skills on the first screen must not be pressable ("it will break the flow"); the project sheets collided where they were stacked; among all the skills, a skill that turned into its logo kept its word's width and the others did not rearrange, worst when pointing fast; the backgrounds between sections ended in hard edges and "should adjust and display blended in"; and "upload pictures to the certifications so we can see how the featured image look like in the website".
- From the same list, the designer wanted to think first ("let's think about a way") about adding skills in the experience "other than the throwing thing", and about skills that are "not only classified per project or per experience" but "play a bigger part with the flow of the testing ... like adding for example postman for whatever". Three ideas were put to them (one prompt for the whole broken site; skills by their part in testing; a skill added once and used again), with the recommendation to take the first two together and the third as the memory of what has been added. **Their answer (2026-12-28): "try what you recommended".** It is built: see "How a skill is added".
- After trying it a third time (2026-12-28), a third list. Made since:
  - "what should i do when i am in the regression section?": the screen now says what to do first, in large plain words.
  - "the mascot facial hair was better before + try another outfit on him, show me the options", and then "let the mascot changes outfits when we click on him".
  - "the cards of the projects where better displayed before (i do not want them stacked on each other like now, revert back how they were)".
  - "on the hero section, make the tips readable".
  - "the layout of the about section is weird, the button is out of nowhere, the current job is thrown and everything else is to the left".
  - "change the cmd place because it's too crowded to the right".
  - "no need for the mascot to follow the cursor movement all the time, he should look at the things he throw or the things are being done, to catch his attention for a short period, we should move the mouse fast left to right so he follows the cursor a bit".
  - "lets try another approach for the experience entries, i don't like a lot the numbers being displayed to the right of the section, suggest other ideas".
  - "the idle chase of the mascot are not working".
- After trying it a fourth time (2026-12-29), a fourth list. Made since:
  - The mascot: "add more outfits and make the white outfit with a check as default"; "try removing the white outline of the mascot"; "add more ways for him to add the skills, one time by phone, the other with keyboard, joystick, ... be creative"; "add more ways for him to capture the magnifier"; "let him sometimes go catch a bug crawling at the bottom of the screen or fly to get rid of it"; "if we click and hold we can take the mascot and move it anywhere to change his location and if thrown, he can go back with parachute or jet".
  - The prompt (the designer calls it the dock, or the cmd): "try adding it at the bottom instead of the top or a mix, start at the bottom and when we are in the projects, it goes back up for example"; "i want it to be interactive, like the user can type the skill to add, of course guided with a hint to what to write now, or simply the user can continue scrolling, so we have many ways"; "the result should be in the cmd bar as well like the real cmd".
  - Experience: "remove the skills tree, add the skills in another way because i want to do this section as a timeline like one of the references i shared earlier", and "change the way the skills are added, because there is many repetitions along the way with the skills tags/pills".
  - About: "instead of the button and the current experience, i want to add the image of hani with the black suit i shared but like the reference i shared earlier, with a twist: the twist is the mascot will be enlarged next to the content, and on hover, we can reveal the real picture, and of course it enters to the testing flow we did".
  - Regression: "i liked the hold and the scroll to check but i felt when the last check is done the switch to white and 'it works' is rushed so we can add the green scan of the section we had earlier right after the checks are completed then we go to the it works and white background switch, or if the user is scrolling, he can while scrolling moving the laser scan".
  - Skills: "only add the tools in the skills not all the skills of all types".
  - Certificates: "when the picture is clicked or hovered over, let it move to the center (look like a popup) so the user can read it or see it up close".
  - A missing section: the degree and the languages stood in one line under the certificates; "we need to make a section for it".
  - Contact: "let the social icons morph as well like the skills", and "we need to add a form as well so the user can reach out".
  - The magnifier: "we need to add a hover state so the user can know to click now".

**Chosen without asking in the fourth round** (the designer gave the list and was not there to ask; each is easy to change, and each is theirs to confirm):

- The terminal stands at the bottom left, and goes up under the top bar only while the projects fill the screen. On a phone it is a strip under the bar.
- Skills already kept are used again with one command, "use kept", instead of one command per skill. That is what removes the repetition.
- The jobs are in the order of time, the earliest first; the dashboard's order is the latest first.
- The line of time runs across the top of the screen, because the terminal has the bottom.
- The first screen got a fourth fault, "in the wrong place" (the figure stands out of place), so that the picture "enters the testing flow" twice: it has to load, and it has to stand right.
- The small helper is not on the first screen any more: the large mascot is the one who types there.
- The white T-shirt with a tick is where the small helper starts (and the lab page). The large mascot beside the About text wears the black suit instead, so that it matches the photograph that shows under it.
- The scan is green and the bug is red: the site's own "passed" and "failed" colours. The brief keeps green, amber and red for statuses and errors, and says an animation must not look like a real result. Both are about this page's own staged faults; **Hani should say whether that is acceptable.**
- "the green scan ... we had earlier": no scan was found in the prototype's code or history, so this one is new: a line of light with a wash behind it.
- A certificate's picture comes to the middle on pointing only after a real move of the pointer and a third of a second's rest, so that pictures passing under a resting pointer stay where they are.
- Languages are set heavier the better they are spoken. That is a reading of "native, fluent, intermediate", not a measure.
- The photograph under the mascot is a stand-in on this computer only (see "What is not in it, or is open").

**How a skill is added: the terminal.** Every skill of the broken site is added the same way, at one terminal (`terminal.ts`). **It stands at the bottom left of the screen, and goes up under the top bar while the projects fill the screen**; on a phone it is a strip under the bar. It has three parts: a row with the sign of every skill kept so far and their count ("12 added"); the last few lines said, like a real command line (a note about what is on screen starts with `#`, a command with `>`, the terminal's answer with a tick); and the line being typed. **A command can be entered in three ways, and they mix freely:**

- **Keep scrolling:** it is typed and entered by itself, as before.
- **Type it:** the whole command stands faintly on the line, as the hint of what to write. Each right letter advances it, Tab completes it, Enter runs it. A hint at the right end of the line says what is possible now ("type it, or keep scrolling", "Tab completes it, Enter runs it", "press Enter", "keep scrolling, or press Enter").
- **Press or tap the terminal:** the same as Enter.

After a key or a press the page moves itself to where the scroll would have brought it; the visitor's own wheel or finger takes over again at once. Keys are left alone while a form field has the focus, and Enter on a focused link or button still presses that.

**A skill is added once** ("add postman"). Its tag leaves the terminal, goes to what it fixes, and its sign joins the kept row; the terminal answers with the part it plays in testing ("postman: check behind the screen"). **A job or project that needs skills already kept uses them all with one command, "use kept"**: their signs leave the kept row together, and the answer says how many ("5 kept skills used again"). No skill is shown being added twice, which was the repetition the designer disliked.

**The part a skill plays in testing.** The six parts of the third round remain, as the words the terminal answers with: find, report, check behind the screen, write the code, automate, keep it fixed. **The tree that drew them in every job is gone**, at the designer's request. **Which skill belongs to which part is a first guess for Hani to check** (`FLOW` in `FixIt.tsx`): find has exploratory and functional testing and UAT support; report has Jira, Jam, Azure DevOps and ClickUp; check behind the screen has API testing, Postman and integration testing; write the code has Python, Java, JavaScript, TypeScript, Git, GitHub and Claude Code; automate has Playwright, Selenium, Appium and Docker; keep it fixed has regression testing. A skill that is not named there goes by its group. When this is built into the site the part should be a field of the skill on the dashboard.

**The experience is a line of time** (the designer's choice on 2026-12-29, after the reference inacionakiti.com, whose history is entries along a line). The jobs stand in the order of time, the earliest first (`page.tsx` sorts them by start date; one line to turn round). A line runs across the top of the screen under the section's name, with one stretch per job: a bar that fills as the scroll passes through that job, its dates, and its company. A press on a stretch goes to that job. The job itself is two columns: on the left its dates, its role very large, and its company; on the right its first line and, under it, its skills as one quiet line of names with their signs (each faint until it is added or used; all clear in the working site). No boxes, no large numbers, and no dots on the line (the designer did not want that reference's dots).

**The mascot.** It is this prototype's own figure (`mascot.ts`; the first prototype keeps its own), drawn from the two photographs the designer gave (not in the repository): curls that are full on top and short at the sides, thin rectangular glasses, and the first prototype's beard and moustache, which the designer preferred. It is still a cartoon built from simple shapes. **It has no outline any more** (the designer asked to try it without). A soft light along its edges keeps the dark hair and suit readable on the dark page; on the light page grey shading does the same for the white T-shirt, more weakly than the outline did. (`outline: true` in what `buddy.ts` is given draws the old outline, for comparison; the page at `/prototypes/mascot` has a switch for it.) **It has twelve outfits and starts in the white T-shirt with a tick**, as the designer asked: T-shirt with a tick, jacket, hoodie, striped top, dungarees, puffer vest, blazer and tie, black suit, lab coat, detective, astronaut, cape. A press on it brings the next (it turns round once and comes back changed). It is never cut at the sides of its picture: when its head, or what it holds, would be, `buddy.ts` moves the whole figure sideways by the least that keeps it in.

**There are two of it.** A large one stands beside the text of the first screen in the black suit, in both sites (see "01 · About" below). The small one is the helper of the broken site (`helper.ts`): it walks in from the side once the first screen is left, and stands beside the terminal (in the bottom left corner while the terminal is up under the bar; in the right corner on a phone). What the helper does:

- **It enters each command on something else**, in turn: a keyboard, a phone, a joystick, one large button it hits with both fists, a microphone.
- **It looks at the work, not at the pointer:** at the terminal while it types, at the tag on its way, at the part being checked again, at the line of the scan, and over the page when nothing is going on. A fast sweep of the pointer from side to side catches its eye for about three seconds. With the pointer on it, it takes the magnifier and holds it up to its eye until the pointer leaves.
- **Left alone for three seconds** (no real pointer move, scroll, press or key; only with a mouse, on a wide screen), **it goes after the magnifier, a different way each time:** it flies to it on a jetpack; it casts a fishing line to it and reels it in; it walks under it and climbs a ladder; it pulls it in with a large magnet; it floats up to it under a bunch of balloons. Then it holds the magnifier. A move of the pointer of more than a few pixels gives the magnifier back and sends the mascot home.
- **Now and then a bug crosses the screen** (the first one 16 seconds after the helper comes in, then every 40 to 60 seconds; only on a wide screen). One crawls along the bottom, and the helper walks over and brings a net down on it; the next one flies, and the helper goes up after it on its jetpack with the net.
- **It can be picked up.** Press on it, move, and it hangs from the pointer with its legs dangling. Put down gently, it stays where it was put, on the ground or hovering on its jetpack in the air, until it is moved again or its screen is left. **Thrown** (let go at more than about 520 pixels a second), it tumbles, bounces off the edges of the screen, and comes back to its place: one time under a parachute, the next on its jetpack. A press without a move still changes its outfit.

**The pointer says when something can be pressed** (the designer asked for a hover state). It is still a magnifier everywhere, as they asked earlier. Over anything that can be pressed its ring turns the accent blue, a second ring spreads out from it about once a second, and a small label at its lower right says what a press does: "click" where nothing else is said, "enter" on the two openings, "run" on the terminal, "go" on the line of time, "open" on a project and on a certificate's picture, "hold" on a part to check again, "send" on the form's button, "write" on the email address, "close" on a picture brought to the middle. `data-cursor` on an element sets the word; an empty one gives the ring and no word (the large mascot, the tools in "Skills").

**Logos.** A skill carries its sign wherever it shows (the terminal's kept row, the tag in flight, the line of skills in a job or a project): for a tool or a language its logo, by the dashboard's own rule (an uploaded logo wins, else the one chosen there, else the built-in one with the same name; the same set as the previous design, so `THIRD_PARTY_NOTICES.md` needs no change). A practice has no logo, so each got a small sign drawn for this prototype (`marks.tsx`): a compass for exploratory testing, a loop for regression, two links for integration, braces for API, a tick for functional, a person for UAT, a star for anything else. **The designer has not asked for these signs**; they stand in so that every skill behaves the same. LinkedIn and GitHub in "Contact" use the same built-in logos.

**The broken site, in order:**

- **The opening.** A dark space, the name, and two tall glowing openings over a floor that mirrors them: a calm white one, "It works", and an unstable blue one, "It's broken", with pieces of a page drifting out of it. The pointer's side of the screen chooses one (on a touch screen, a press on it does); scrolling flies the camera into it until its light fills the screen. The name's letters grow wider under the pointer: the one thing the designer liked in the first prototype.
- **01 · About.** The statement at the top left, the text under it, and **beside them the mascot, large, where a portrait would stand**. The designer asked for Hani's picture in the black suit as in the reference inacionakiti.com (a large portrait beside the headline), with a twist: the mascot stands there, and **pointing at it shows the real photograph under it**. A round opening follows the pointer and grows while the pointer rests; a press or a tap shows the whole photograph, and another puts the mascot back. The photograph is the portrait from the dashboard, enlarged so that its face lies on the mascot's face (a cartoon's head is far larger than a real one, so the two cannot match as wholes); without a portrait there is the mascot and nothing under it. The screen arrives broken in four ways: the statement's words are scattered ("01 layout"), the text never finishes loading ("02"), the picture is missing, with a broken-picture sign, "portrait.jpg" and "404 · not found" ("03"), and the figure, once it loads, stands out of place and aslant ("04 in the wrong place"). The screen is held while four skills are added at the terminal: exploratory testing marks the four problems; API testing brings the text and the picture in; functional testing puts the words and the figure in place; Playwright checks every part again. Each skill's tag leaves the terminal, travels to every part it acts on, and goes to its place among the kept signs. Once its picture is there the large mascot types this screen's commands itself; the small helper comes in after this screen.
- **02 · Experience.** A line of time (see "The experience is a line of time"). One job fills the screen at a time and the row moves sideways. Every job arrives broken in the same way (the letters of its title loose, its other lines out of place, "Invalid Date" where its dates belong): the designer asked for one manner in a section. **The skills that fix a job are the ones Hani used in it**, as each skill's links on the dashboard say. The kept ones are used first, together ("use kept"); then each new one is added by name. Each puts more of the job right and lights up in the job's line of skills. A job takes as much scroll as its commands need.
- **03 · Projects.** Sheets that pass by in depth, one in front at a time, each swaying a little. Those that wait lie in a heap: small, far back and aslant, side by side so that none lies on another (the designer asked for this earlier display back after it had been replaced by a stack). The one in front is lifted out, faint and marked "404 · not found", until the skills linked to that project put it right. **The terminal is up under the top bar here**, out of the heap's way; the section's name stands beside it, and the helper in the bottom left corner.
- **Regression.** Everything checked once more, and the visitor does it. "run regression --this-page" is typed at the terminal. The screen says what to do before anything else: "Hold the magnifier on each part until its ring closes." and, smaller, "Or keep scrolling, and I run the checks for you." (on a touch screen, "Tap each part to check it."). About, Experience and Projects wait, each with a ring that breathes and the words "hold to check". Holding the pointer on one (or pressing it) runs its check: the ring closes, it says "checking, keep holding", its letters are shaken and hold, and it is ticked "still fixed"; taking the pointer away early drops the check. A count under them and the terminal's answer say how many are done. A visitor who only scrolls gets the same checks run one after the other. **Once all are ticked, a line of green light goes down the whole screen with a wash trailing behind it ("Scanning the whole page"), and each part turns green as the line passes it.** Where the visitor checked every part by hand the line goes down by itself in about two seconds; a visitor who scrolls moves it with the scroll, down and back up. Only when it has reached the bottom does the working site's light spread from the middle, "It works." fills the screen, and the page is light from there on: the broken site has become the working one. (The designer found the change to white rushed when it came straight after the last check.) The helper and the terminal leave. Scrolling back up above the screen undoes it.
- **04 · Skills.** **The tools only** (the designer asked for the tools, not every kind of skill; the languages and the practices show where they were used, in the jobs and projects). Loose in the air, no boxes. The tool pointed at (or pressed, or reached by keyboard) melts into its logo, and a line under them says its name and where it was used. A logo needs less room than its word, so the others on its line close up to it from both sides, and the logo stays under the pointer.
- **05 · Certificates.** A wheel that turns with the scroll, the one in front large and sharp, and beside it the certificate's picture from the dashboard as a sheet turned a little toward the words (above the name on a phone); as the wheel turns the picture leaves upward and the next comes from below. **The picture can be brought to the middle of the screen, large enough to read:** pointing at it for a third of a second does it (only after a real move of the pointer), and so does a press, which also keeps it there. It goes back when the pointer leaves it (if it was only pointed at), on a press, on Escape, or when the page is scrolled. The magnifier still enlarges it there. A certificate without a picture shows its name alone.
- **06 · Education and languages.** New; it was one quiet line under the certificates. The degree in large light type with its field in grey under it, then the university and the year. Under them the languages as very large words, each set heavier the better it is spoken, with its level in small type; their letters widen under the pointer, as the name's do.
- **07 · Contact.** The email address very large (its letters widen under the pointer too); **a form** (name, email, message), which is the site's own: the same checks, limits and action as the previous design's form, so a message sent from the prototype is stored and mailed like any other; and LinkedIn and GitHub as large quiet words that **melt into their logos under the pointer**, as the tools do. The CV when there is one.

**The working site** has the same sections whole and light, with the large mascot on its first screen and the photograph under it. It has no terminal, no regression screen and no helper.

**The opening's hints** ("Two ways in. Choose one, then scroll." and the line under each opening) are large and light; they were small grey mono text, and the designer could not read them.

With "reduce motion", or where the 3D can't run, nothing is pinned or flies: the two openings are two plain buttons, every section is a plain block with all its text, the first screen shows the photograph itself beside the text (and no mascot), a certificate's picture comes to the middle only when pressed, and the broken way shows everything fixed (and stays dark to the end).

How it is built: the page is plain HTML first, and whole. What moves is styled under `.fx[data-live]:not([data-still])`, and what is broken under `.fx[data-fixing="1"]`. `FixIt.tsx` works out the whole transcript of the terminal as a list of entries (what is typed, what is answered, the notes between, and where in its stretch of the page each starts, is entered and is done) and writes every line of it into the page; it also works out which skills are new and which are kept at each job and project, and how much scroll each gets. `runtime.ts` follows the scroll, eased, and writes numbers to the page as custom properties (on the first screen how far each part is marked, fixed and checked: `--m`, `--t`, `--ok`; for each job and project how far its skills have arrived: `--t`; the line of time; the scan); the styles do the rest. `terminal.ts` shows the transcript's lines as the scroll or the visitor's keys reach them, and draws the line being typed. `helper.ts` is everything the small mascot does. `scene.ts` is the 3D opening (three.js, loaded after the page), `mascot.ts` the mascot's figure, outfits and props, `buddy.ts` its canvas (one for the helper; one for the large figure, which `runtime.ts` makes as the page starts and moves into the figure of whichever way in is shown), `marks.tsx` the skills' signs, `MascotLab.tsx` the page at `/prototypes/mascot`. What runs on time and not on scroll: the mascots, the skills closing up round a logo, a certificate's picture coming to the middle, the regression's checks, its scan where every part was checked by hand, and its light. **The page moves by itself only when the visitor has asked for it:** after a key or a press at the terminal, and after a press on the line of time; their own wheel or finger stops it at once. The page is dark while the openings show, then light where the site works, and dark where it is broken until the regression screen; the visitor's own theme returns on leaving.

What is not in it, or is open:

- **All wording is a placeholder for Hani to check**: the two openings' labels, what each skill is said to do on the first screen, the problem labels, the terminal's notes, commands, answers and hints, the names of the six parts of testing, the regression screen's words, the words on the magnifier, and the headings. It is all about this page's own staged faults, so it shows no real test result; Hani should confirm it reads that way. Marks, tags and "still fixed" are blue. **Two things are not blue any more: the scan after the regression's checks is green, as the designer asked, and the bug the mascot catches is red.** Both are the site's status colours, which the brief keeps for statuses and errors. Hani should say whether these two uses are acceptable; otherwise the scan can be blue and the bug dark.
- On the first screen, which skill fixes which fault is a first attempt; each step uses the first of its names that the published skills hold (for example "API testing", else "Postman"), so it never shows a skill Hani has not listed. In jobs and projects nothing is invented: the skills are the linked ones. A job or project with no linked skill simply comes right as it is scrolled.
- Two skills, Java and ClickUp, are linked to no job or project today, so nothing in the broken site adds them and the terminal's count stops at 20 of 22. ClickUp still shows among the tools in "Skills"; **Java shows nowhere on the page** now that "Skills" holds the tools only. Hani can link them on the dashboard.
- Each job shows its first line only (the first bullet). The project links go to the previous design's project pages, through the redirect.
- **The portrait on this computer is a stand-in.** The dashboard had no portrait. For the first screen, the photograph in the black suit that the designer gave was cropped (836 by 1341) and stored as the site's portrait in this computer's database, draft and published copy alike, the way the dashboard's upload does, with the description "Hani Fayed in a black suit, standing in front of glass doors". The file is in the uploads folder, not in the repository, and no other computer has it. **Hani should upload the real portrait through the dashboard** ("Home and About", then "Portrait"). Where the face is in the photograph and how much the photograph is enlarged are set by hand for this one picture (`--zoom`, `--face-x` and `--face-y` on `.fx-figure-photo` in `fix-it.css`); another picture needs other numbers. A real build needs the face's place for each portrait, set on the dashboard or found in the picture.
- **Certificate pictures in this computer's database are stand-ins.** The designer put a test picture of their own on the first certification through the dashboard. At their request ("upload pictures to the certifications") the other four got abstract pictures that say "Sample picture" on them, added to the local database the way the dashboard's upload does (draft and published copy alike); the files are in the uploads folder, not in the repository, and no other computer has them. Real pictures go in through the dashboard: Certifications, then "Certificate image". Projects still have no pictures. The organisation's logo beside a certificate, which the designer liked in a reference, is not there.
- **This computer's database also has a fourth project, "Messi Messi Messi"**, a test entry made through the dashboard. It is not Hani's content and exists nowhere else.
- The mascot is a cartoon figure built from shapes in code. A finished one needs a drawing or a model from the designer.
- No menu, and no bottom bar for phones yet. Only the switch between the two ways is on top.
- The font is Archivo alone, light for text and heavy for the name; a proposal, as before.
- **The heap of projects holds four.** The waiting sheets stand side by side across the screen; with five or more projects they would lie on each other again (Hani has three). The sheet in front still covers the top edge of those that wait, as it did in the first heap.
- **The kept row holds about thirty signs.** Past twenty they move closer together to share the row; far more than thirty skills would need a second row or a count alone.
- **On a phone** the terminal can be tapped and scrolled, not typed at (no keyboard comes up, on purpose: it would cover the page). The helper stays in its corner there: no chases, no bug. It can still be pressed for its next outfit, and picked up.
- **Choosing a way draws the page again.** At the opening the page is the working site until the pointer's side is taken, 30% into the opening's scroll. If that side is the broken site, React draws the page anew and the browser lays it out: one frame of about 70 ms on the development server, in the middle of the flight toward the opening. To remove it, keep both ways in the page and show one, or take the choice while the page rests.
- Checked on 2026-12-29, after the designer's fourth list: lint, the type check, the unit tests (86) and a production build pass. In Chrome with a graphics card, at 1440 by 860 (the first screen also at 1280 by 720 and 1024 by 640), in pictures and by scripted use: the whole broken site by wheel (all 38 skills of the jobs and projects light up, the count reaches 20, twenty signs are kept, the page turns light at the regression screen, both switches between the two ways, leaving the page puts the theme back; no errors in the console) and the working site from the opening; the terminal by typing part of a command, Tab, Enter and a press on it, each taking the page to the next command; the first screen's four faults and their fixes; the photograph under the mascot by pointing and by pressing, in both sites and after changing from one to the other and back; the line of time and a press on it; the regression by holding, by pressing and by scrolling, its scan and the change to the light page; the tools turning into their logos and the line that says where each was used; a certificate's picture coming to the middle by pointing and by pressing, and going back by Escape, by a press on it, by scrolling and by moving away; the form's three messages when it is sent empty (no message was sent); the helper walking in, going after the pointer in its five ways, the bug and the net, carried, put down, thrown and back by parachute and by jetpack, its next outfit on a press, and a different thing to type on at each command; the magnifier's words "enter", "run", "go", "open", "hold" and "close"; a phone size (390 by 844) with touch (a tap on the terminal, a tap on the large figure, carrying the helper); and reduced motion (the plain page, whole). In Playwright's WebKit (Safari's engine) and Firefox: the whole broken site by wheel, without errors, and pictures of every section; at the same scroll positions in the projects and the certificates the three engines show the same.
- **Frame times, measured** on 2026-12-29 in Chrome on the development server: a visible window of 1728 by 1000 at double density on a 120 Hz screen (a frame is 8.3 ms), scrolling by wheel in bursts, a fresh browser for each run. **Runs that no outside burst fell into** (see the trap "A stall that falls somewhere else on every run") had no frame over 26 ms on the first screen, in the projects and on the regression screen, none over 34 ms in the experience, the skills, the certificates and the education, and no late frame at all on the way from the top of the page into the first screen or where the helper first shows. About half of the runs were such runs; each of the others had one burst of 100 to 360 ms, at a different place every time, as the control page had. **What is left, and comes every time:** one frame of 66 to 75 ms when a way is chosen at the opening (above); one of 33 to 42 ms when the page turns light on the regression screen, under the light that covers the screen then; and uneven frames in the page's first second. **Removed in this round** (each came on every run before): 165 to 175 ms where the figure's picture arrives, 33 to 50 ms where the first screen comes into view, and 75 to 100 ms on arriving at "Skills". Not measured in this round: Safari's and Firefox's engines (the figures of the third round no longer apply, the page has changed since), and the built site, where React is faster than on the development server.
- **Not checked:** Safari and Firefox themselves, a real phone, a slow computer, a computer without a graphics card, a screen reader, keyboard-only use of the pinned sections, and the built site. The prototype has no automated tests, and the Playwright suites have not been run on `phase-ui/ux` since the fresh start.

**Traps met while building it** (each cost time; keep them in mind for the real pages):

- **No blur on things that move in 3D.** A frosted sheet (`backdrop-filter`) that also had a blur of its own changing from frame to frame stalled Chrome for a quarter of a second per skill, with the page's script idle: the wait is in the graphics process. The moving sheets now have neither (a fuller fill reads the same), and the jobs' two blurs that changed while skills landed are gone too. A blur that does not change, on something that does not move, is fine.
- **No animation inside a sheet that is turned in 3D.** The sheets' sway was a CSS animation on the sheet's content; Firefox then drew every sheet anew on every frame. The sway is now part of the sheet's own turn (`--sway`, set by `runtime.ts`).
- **A skill in the air is not the skill in the job.** It is one of twelve spare tags that lie over the page (`.fx-flyer`, made by `runtime.ts`), so nothing inside a job or a project moves. It starts at the terminal's line, or at the skill's kept sign when kept skills are used again (then it is the sign alone, without the name). The name in the job's line of skills lights up when it lands.
- **The magnifier's copy of the page drops every `id`**, so a shape pointed at with `<use href="#…">` is blank under the magnifier. Logos are therefore drawn in full where they stand. Things that lie over the page (the spare pills) carry `data-lens-skip`.
- **The filter that melts a word into its logo** (`#fx-melt`) sets opacity from a table. Multiplying it (`feColorMatrix`) gave wrong colours in Safari's engine. It is set from the script as an inline style, and only while a word is melting.
- **Shared code touched, defaults unchanged:** `magnifier-pointer.ts` takes `{ wrap: false }` (stay a magnifier over what can be pressed) and, with it, `label` (the word shown beside the ring over what can be pressed, and the spreading ring); it has `takeMagnifier(spot)` (something on the page holds the magnifier), whose spot can say `shown: true` (the ring stays in view while it is pulled along a fishing line or toward a magnet). The previous design passes none of these. The first prototype's mascot (`two-views/mascot.ts`) learnt three moves and says where its hands, foot and head are; the first prototype does not use them. `fix-it` has its own figure since the second round (`fix-it/mascot.ts`) and imports nothing from the first prototype's folder any more.
- **Changing from one way to the other must happen in one step.** The content, the scroll position and the colours now change together (`flushSync`, then the jump, in `FixIt.tsx`). Scrolling smoothly to the top after the change left the page in the other way's colours for half a second.
- **A flat fill held over the page must let go before its screen scrolls away.** The opening's light and the regression's light now thin out at the end of their track (`--after`), and the opening drops its own dark and its 3D picture once the light covers it; otherwise their lower edge showed as a hard line against the glow behind.
- **What is pointed at must not move.** Among all the skills only what is drawn moves (`--dx` on the word and the logo); each skill's place, which is what the pointer hits, stays put. Moving the places made the picked skill change under a resting pointer.
- **A sheet that sways dips behind a sheet close behind it.** That is what the designer saw as a fault in the first heap of projects. The waiting sheets now stand side by side and far behind the one in front, so none can cut through another.
- **A rule for the broken way must be as strong as the rule it replaces.** What moves is styled under `.fx[data-live]:not([data-still])`, which counts as four classes. A rule that starts with only `.fx[data-belt="1"]` or a media query loses to it without any warning: the prompt was invisible, and the phone's spacing did nothing, until those rules carried the same start.
- **Text that changes makes the magnifier copy the whole page again.** The magnifier keeps a copy of the page (`magnifier-lens.ts`) and rebuilds it whenever any text or element in the page changes, at most every 0.4 seconds while it shows; a changed attribute or style is only copied across. A line typed letter by letter would rebuild it for every letter. So the terminal's line never changes its text: the command is an attribute (`data-cmd`), the number of letters typed a custom property (`--n`), and the styles draw both (`attr()` and a width in `ch`). All the terminal's lines are in the page from the start and are only shown or hidden. Keep to this for anything that changes often.
- **What follows the pointer must keep its own state.** Which tool is pointed at was kept by the whole page (`useState` in `FixIt`), so a tool that scrolled under a resting pointer drew the whole page again: 40 ms of React on the development server, and with the magnifier's fresh copy a frame of 75 to 100 ms on every arrival at "Skills". The tools are now a component of their own (`Cloud`), and every tool's line is in the page from the start with only the pointed one shown, so pointing changes an attribute and no text.
- **A stall that falls somewhere else on every run is not the page's.** On this Mac a control page with nothing of the prototype in it (a turning gradient, moving text) had bursts of late frames of 65 to 216 ms about every 37 seconds: other programs were using the graphics card. Chrome's own trace shows such a burst as the graphics process waiting (`CALayerTreeCoordinator::ApplyBackpressure`), with nothing unusual in the page's work. Before chasing a stall, repeat the run several times and run a control page; only a stall that comes back at the same place is the page's. A stall of the page's own shows what ran: in the trace (`browser.startTracing` in Playwright, with a `performance.mark` at each late frame) or in the long-animation-frame entries.
- **A grid lets its content push it wider than its box.** The terminal is a grid; when its row of kept signs grew long the whole terminal's content became wider than its frame. `grid-template-columns: minmax(0, 1fr)` holds it, and the signs move closer together.
- **What is done must stop asking to be pressed.** The magnifier's word comes from what lies under the pointer, seen or not: the regression's parts went on saying "hold" under the light that covered them, until a checked part stopped taking the pointer (`pointer-events: none`).
- **A mascot's first picture stalls the page, in three ways.** All three were measured in Chrome with the page's script idle or nearly so; the first two waits are in the graphics process. (1) The first drawing built the shaders: 170 to 330 ms. `buddy.ts` now has the graphics card build them ahead (`prepare()`: three's `compileAsync`, with every outfit and prop already in the scene, hidden) and draws nothing until that is over. (2) The first time the browser *showed* the large figure's canvas cost about 170 ms more. Chrome leaves a part with `opacity: 0` out of what it sends to the screen, so this fell where the figure's missing picture "arrives", in the middle of the scroll, on every visit. The figure's box is therefore never wholly clear (`opacity: max(var(--t), 0.001)` in `fix-it.css`). (3) Making a mascot takes about 40 ms of script, which fell in the scroll, at the moment the figure or the helper first came into view. The large figure's canvas is now made by `runtime.ts` as the page starts (one canvas, moved into the figure of whichever way in is shown) and draws once straight away, wherever the page is; the helper's is made, and drawn once, while the page rests (`ahead` in `helper.ts`). **The rule for the real pages:** make a 3D canvas when the page starts or while it rests, draw on it once at once, and never hide one that will be revealed later with `opacity: 0`.
- **The page does not know where the pointer is until it moves.** A visitor who loads the page and only scrolls has sent no pointer move, so anything that needs the pointer's place (the mascot's chase, its look) did nothing. A wheel event carries the pointer's place too; `runtime.ts` now reads it there.
- **A browser window that is covered stops drawing.** A frame-time run in a visible Firefox window gave frames of 8 and 64 seconds because another window lay over it. Measure with the window in front, and repeat a run that shows one odd long frame before believing it.

### The first prototype: two views (rejected; the whole story, 2026-12-28)

Open `/prototypes/two-views`. It is kept out of search engines, shows the published content, and adds no package. The files are `src/app/prototypes/two-views/page.tsx` and `src/components/prototypes/two-views/`. Add `?view=tester`, `?look=line`, `?tone=calm` or `?fixed=1` to the address to open a variation; the "Prototype options" box does the same and is not part of the design.

**What the designer said about the look.** The first version looked like a wireframe, and the designer said everything about its look was wrong. The look was redone the same day after birkar.me (below). On seeing the second look the designer said the first "was better", and then: leave it as it is and continue with the other steps, because this is only a prototype and not the expected design. So: **do not restyle the prototype again without being asked; the look is the designer's to define later.** The first look was never committed; it can be rebuilt from this session's record if the designer wants it back.

**The designer's verdict on the whole prototype (2026-12-28).** In the designer's words: "too boxy and oldfashioned"; the references "was modern and far better"; "the bug is not convinant"; "we need something else as 2 pillars"; "i want the skills to help solving the issue, like adding skills can help solve"; "i liked only the hover animation u did for the name in the hero section"; "i hate the way the skills are displayed"; "the user view is very weak (it's not an online resume so don't list stuff that way)". What follows from it:

- Keep: the name's letters widening under the pointer. Nothing else is approved.
- Drop: solid rectangles and walls of cells, rows of content with rules between them, and any page that lists the content like a CV.
- The leaning letter with a beetle is not a convincing problem. Something else must be broken. Open.
- Skills must not be displayed as a list or wall: adding a skill should help solve the problem. Open how.
- "Two pillars" is not yet clear (the two choices at the start, or the two ideas the site stands on). Asked.
- Compared with the references again after this verdict: they are one continuous space with depth, soft light and glow, light type, and one central object that changes as the visitor scrolls, with the content arriving inside that scene. The prototype is flat blocks, very heavy type and lists. That is the gap.

The look it has now (rejected):

- **Type.** Very heavy, narrow headings (Archivo, weight 900) against a large italic serif (Instrument Serif); Space Mono only for tiny labels. Both new fonts are free and come from Google Fonts through `next/font`, loaded on this page only. Sentence case is kept.
- **Solid blocks** of black, light grey and blue in a collage. The background is a dotted grid that bulges around the pointer.
- **3D.** The name stands as heavy letters with white fronts and dark sides on a dotted floor; the wrong letter turns blue when it is found. The letter shapes are Archivo Black, stored in `archivo-black-shapes.json` (see `THIRD_PARTY_NOTICES.md`).
- **Mascot.** A cartoon figure with a large head, curly hair, beard and glasses, a blue jacket and a magnifier, built from simple shapes in code. A drawn or modelled mascot would look better; a supplied file can replace it.

What is in it:

- **User view (light).** The name on two blocks, one letter out of line with a beetle on it, the mascot with a speech block, and the two choices: "Use the site" and "Break it to improve it". Then the sections with the content.
- **The twist, in two places.** Pressing the wrong letter opens the tester view in a spreading circle. Scrolling to the very end of the user view shows "Everything worked. Almost everything.", a beetle walks in, the dark opens under it, and the tester view takes over from the top.
- **Tester view (dark): the bug's life in eight steps**, each showing one section. A rail along the bottom names the current step and jumps to any step.
  1. **Found** (opening). The mascot walks along the 3D name to the letter that leans; a ticket appears with severity, priority and urgency.
  2. **Inspect** (About). The mascot's magnifier grows into the About section seen "from the inside": outlines, each box's real size, what it holds.
  3. **Investigate** (Experience). "Follow it back through the history": the jobs pass sideways, newest first, while the mascot walks along a line below.
  4. **Test** (Skills). By hand first: the practices, whose cells give way under the pointer. Then automated: a frame runs through the languages and tools by itself, again and again.
  5. **Report** (Projects). The bug written down with steps, expected, actual and a picture as evidence; then the projects.
  6. **Retest** (Certifications). The first fix fails, the letter now leans the other way, and the bug is reopened; the second fix passes against three acceptance criteria. Then the certifications.
  7. **Regression** (the whole site). Every section is checked again, row by row. Then "Approved".
  8. **Closed** (Contact). The ticket with its whole life and a "Closed" stamp, the email and links, and a button "See the site, fixed".
- **The site, fixed.** Once step 8 is reached, the user view shows the letter standing straight, no beetle, "Fixed. Thank you for testing.", and an ordinary end without the twist.
- **Two mascots and two tones to compare**: shaded or line-drawn, playful or calm wording. They mix freely.
- With "reduce motion", or where the 3D can't run, nothing is pinned or moves with the scroll: every step follows the one before as a plain page with all its text. It has no picture of the 3D scene yet.

How the later steps are built: each is a plain page first. Where scripts run and motion is wanted (`.tv[data-live]:not([data-still])`), `runtime.ts` writes each stretch's progress to it as `--p`, and the styles do the rest with `calc()`. The visitor's scroll is never taken over.

What is not in it, or is open:

- Extra bugs to find with the magnifier, the bottom menu for phones, and pictures or logos for the certificates.
- **All wording is a placeholder for Hani to check**: every line of the story, the ticket's severity, priority and urgency, the bug report, the acceptance criteria and the statuses. All of it is about this page's own planted bug, so it shows no real test result; Hani should still confirm it reads that way. The ticks are blue, not green, for the same reason.
- How the story links each step to its section is a first attempt ("a report needs evidence: the projects", "checked against a standard myself: the certifications"). The designer and Hani should say where a link feels forced.
- The mascot follows two photos Hani sent the designer. The photos are not in the repository and must not be added.
- The wrong letter is the last "y" of the name (or the last letter of a name without one). A name with letters that hang below the line elsewhere would need more work in the 3D.
- Checked on 2026-12-28: lint, the type check, the unit tests (86) and a production build pass. In Chrome at a desktop and a phone size, with a graphics card: both views, both ways into the tester view, every step, the rail, the options, the fixed site, leaving to a project page and coming back, and reduced motion work. Scrolling the whole tester view ran at 60 frames a second, with one pause of a tenth of a second. Not checked: Firefox, Safari, a real phone, a slow computer, a screen reader. It has no automated tests, and the Playwright suites have not been run on `phase-ui/ux` since the fresh start.
- The view changes the theme: the tester view is dark, and the visitor's own theme returns on leaving the page. Whether the theme button becomes this switch on the real site is open.
- The fonts are a proposal. If the designer keeps them, the brief's "today Space Grotesk and Space Mono" changes with them; if not, remove their entries from `THIRD_PARTY_NOTICES.md`.

### Decided by the designer (2026-12-28)

- Black and white, with today's blue as the one accent colour.
- The magnifier cursor stays, with its latest zoom effect, and the background bends around it.
- A mascot that looks like Hani: try a 3D one and a line-drawn one, then choose.
- After the first prototype: no boxes, cells or lists of content ("it's not an online resume"); the look should be as modern as the references; skills are shown by what they solve; the name's hover animation stays. What replaced the bug is under "The prototype: fix it".

### The story (designer, 2026-12-28; agreed in outline, details still open)

**Two views of the same site.**

- **User view:** the site as normal: clean, calm, all the content. The black box: only the product shows.
- **Tester view:** the same content, revealed through a bug's life, with the mascot, the magnifier, bugs and interactions. The white box: the inside shows.
- The visitor chooses between them at the start (the designer's "blue pill, red pill"). In the user view, a twist leads into the tester view. Where and how the twist happens is open.
- The designer liked carrying the two views with the two themes: light is the user view, dark is the tester view. Open: someone who only wants a dark screen then gets the tester view.

**Tester view: one main bug from start to finish.** Start with this mapping and fix it along the way.

| Step in the bug's life | Section it reveals |
|---|---|
| Found, with a priority, a severity and an urgency | Opening |
| Inspect | About |
| Investigate | Experience |
| Manual (explore, how to break it, A to Z) and automation | Skills |
| Report | Projects |
| Fixed, then tested again against the acceptance criteria; a failure sends it back into the bug flow | Certifications |
| Regression over the whole site, then approval and closed | Contact |

- The mascot tests as the visitor scrolls, so nobody has to play to see the content. Extra bugs can be found with the magnifier. To try.
- To try in prototypes: a playful and a calm tone; a 3D and a line-drawn mascot.
- Dropped: "happy path first, then break it" as the pace of the page, because a happy path does not turn into negative testing.

**From the designer's interview with Hani** (the highlighted points should appear in the story):

- QA is bugs, inspecting, automation, details, testing, "break to improve", and responsibility. Hani: problem solving, a perfectionist, attention to detail.
- A bug has a priority, a severity and an urgency. Some findings are enhancements. Reporting matters.
- Automation is for stability, regression (new work must not break old), saving time and efficiency. Manual testing is for exploring, finding how to break it, and walking a flow from A to Z.
- Happy path: the normal, expected case. Negative testing: on purpose, for validations.
- A bug's life: found, inspected (network, back end or front end), investigated, reported, fixed by the developer, tested again against the acceptance criteria, then closed or reopened.
- A feature's life: requirements met, test cases, execution, manual regression, automation code, automated regression, approval. If the requirements are not met, it goes back into the bug flow.
- White box (access to the code) and black box (no access).

### Liked in the references for the new design (feedback of 2026-12-28)

Wanted overall: storytelling, very smooth scrolling and parallax, and transitions between scenes.

| Take | From |
|---|---|
| Heading built like blocks, a mascot walking on it, the magnifier "with fluid" | birkar.me |
| A mascot that looks like Hani; where it is used is still open | birkar.me |
| The magnifier cursor comes back, with its latest zoom effect (`magnifier-pointer.ts`, `magnifier-lens.ts`) | Fly |
| Hover effect in the opening, text reveals | bleibtgleich.dev |
| 3D world that turns into a flat page; project cards that appear, move and wave | orchestrated.nl, melon.studio |
| Skewed, moving cards | sztanki.com |
| Horizontal timeline, without the dots | inacionakiti.com |
| Picture, text in the centre, logo: for the certificates | carterogunsola.com |
| Bottom menu bar, maybe on phones | unanim.studio |
| Line-drawn scenes, neither still pictures nor full 3D | byholm.co |
| Dark and light themes that really differ | flyshare.design |
| Clean transitions, smoothness | dennypratama.com, daikifujita.com, emotion-agency.com, aleph-studios.beaucoup.studio, twks.ch |

Dropped: studiomacaco.ch, suho.studio, brand.helloasso.com, and the dots of inacionakiti.com.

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
