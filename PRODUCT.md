# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyone who may meet Hani's work: recruiters and HR who skim quickly, QA leads and engineering managers who read deeper, and freelance clients. No group is put above the others (Hani's answer, 2026-12-25). They open a link from an application, a profile or a message, on a laptop or a phone, and want to know what Hani does, how well, and how to reach them.

## Product Purpose

The personal portfolio of Hani Fayed, QA engineer. It shows their skills through a creative 3D journey: the site starts broken and is repaired as the visitor scrolls. **Success is a visitor who contacts Hani**, through the contact form or by email. Downloading the CV and opening a project are welcome steps on the way.

## Positioning

A tester's site that is itself under test: visitors see real faults on a real page, measured live and put right, instead of reading that Hani has attention to detail.

What Hani says sets them apart, all true and usable:

- Tests by hand and builds automated suites.
- Starts early: reviews specifications before testing begins.
- Finds the root cause, and reports it with clear steps and evidence.
- Attention to detail, and solving problems.

## Capabilities and Constraints

- Content comes from a database and is edited in a private dashboard: site text, experience, skills, certifications, projects, education, languages, CV, portrait. The look must work with whatever content is there.
- Pages: home (opening, about, experience, skills and certifications, projects), one page per project, contact.
- Next.js, prerendered pages. Nothing may load from other origins, so fonts, models and images are hosted with the site.
- Free tools and plans only. It will run on shared hosting (Hostinger).
- Checks shown to visitors measure the real page in their own browser. Nothing on the site may look like a stored or invented test result.

## Brand Commitments

- Name: Hani Fayed. Role: QA Engineer. Initials HF; logo and site icon can be replaced from the dashboard.
- Voice: plain English, sentence case. No "results-driven" or "passionate".
- The magnifier cursor stays: small, enlarging the page under it, and becoming the border of any button it is over.
- Bugs that visitors can catch stay. So do pixel rulers, picking pieces up, and the page tipping into 3D.
- Binding wishes for the new look (2026-12-25): light and calm; precise and modern; broken but readable on arrival; creative, but not too much. Colours and fonts are those of the original website (Hani, 2026-12-25): blue `#0068C9`, Space Grotesk and Space Mono. Rejected: yellow and black, sage green with a serif, indigo with rainbow colours, and pale grey with orange ("Taken apart").

## Evidence on Hand

- Real content: `src/db/seed/cv-content.ts`, taken from Hani's CV. Tools include Playwright, Postman and Appium.
- Real projects, including a public SauceDemo automation suite.
- One portrait: outdoors, denim jacket, hills behind.
- No testimonials, client names, usage numbers or test statistics exist. Do not invent any. The healthcare company in the Careers Portal project stays unnamed. No phone number and no location on the site.

## Product Principles

1. Show the skill, don't claim it: every effect should be something a tester would notice, measure or fix.
2. The person comes before the show: name, role and ways to get in touch are readable at every moment.
3. The visitor is in charge: scrolling is never locked, everything can be skipped, and fixed things stay fixed.
4. Everything shown is true, and measured where it is a number.

## Accessibility & Inclusion

WCAG 2.2 AA, checked on every public page. Reduced motion gives a complete, still site. The whole journey works with a keyboard, a screen reader and touch.
