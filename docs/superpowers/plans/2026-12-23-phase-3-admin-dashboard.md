# Phase 3: Admin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hani manages every piece of content without code: add, edit, delete and reorder projects, experience, skills, certifications, education and languages; edit the home intro, About text and links; link skills to jobs and projects; save drafts, preview, publish and unpublish; upload images with alt text and replace the CV; read, mark and delete contact messages; see the latest test runs.

**Architecture:** One content registry (`src/admin/registry.ts`) describes each content type (table, Zod schema, form fields, list title). Generic Server Actions (`src/admin/actions.ts`) save drafts, publish, unpublish, reorder and delete; every action starts with `requireAdmin()`. Publishing copies `draft` to `published`, then calls `updateTag("content")` and `forgetProjectSlugs()`. Preview uses Next's Draft Mode, enabled only by an admin-only route; the cached public loaders read `draftMode().isEnabled` and return drafts while it is on.

**Tech Stack:** as before; no new libraries.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-design.md` and the original brief ("Admin dashboard" section).

## Global Constraints

- Every admin page and every action checks the session and admin role on the server (`requireAdmin()`), not just the interface.
- Public pages show published content only; drafts are visible only in preview, only to the signed-in admin.
- Deleting always asks for confirmation in an in-page dialog (no browser `confirm()`).
- Plain, fast, usable on a 360 px phone. No animations.
- Uploads: images JPEG, PNG or WebP up to 5 MB; the CV PDF up to 5 MB; type checked from the file's first bytes, not its name. Server Action body limit raised to 6 MB.
- Status words used everywhere: "Published", "Draft only", "Unpublished changes". Buttons: "Save draft", "Publish", "Unpublish", "Preview", "Delete".

## Review Focus

1. **A draft edit is never visible to visitors** before Publish, including on cached pages. Pinned in Task 4 (`admin-publish.spec.ts`).
2. **Preview cannot be turned on without signing in** (`/admin/preview` redirects to login). Pinned in Task 4.
3. **A file renamed to `.jpg` that is not an image** is refused with a clear message. Pinned in Task 5.
4. **Two projects with the same address (slug)** cannot be saved. Pinned in Task 3.
5. **Removing the CV** hides "Download CV" and `/cv` answers 404. Pinned in Task 5.

---

### Task 1: Test layout for admin edits
- [ ] Playwright projects: the three browser projects run public and read-only admin tests in parallel; a new `admin-edits` project (Chromium, one worker, `tests/specs-admin`) runs after them, then `password-reset` last. Admin edits create their own items and remove them afterwards, so public tests never see them.
- [ ] Fixture `adminPage`: signs in once and reuses the session.

### Task 2: Dashboard shell and overview
- [ ] Layout with navigation (Overview, Home and About, Experience, Projects, Skills, Certifications, Education, Languages, Files, Messages, Test runs, View site, Sign out); stacks on phones.
- [ ] Overview: unread message count, content counts by status, latest test run or "No test runs yet."
- [ ] Tests: every admin page redirects to login when signed out; nav reaches every page; no sideways scroll at 360 px.

### Task 3: Content editing (all list types)
**Interfaces:** `saveDraft(type, id | null, formData)`, `publishItem(type, id)`, `unpublishItem(type, id)`, `moveItem(type, id, "up" | "down")`, `deleteItem(type, id)`; `itemStatus(draft, published): "Published" | "Draft only" | "Unpublished changes"`.
- [ ] List page per type: title, status, Move up / Move down, Edit, Delete (dialog). "Add …" button.
- [ ] Edit page per type: fields from the registry; lists entered one per line (bullets, highlights, tools); links as "Label | https://…" per line; skills get checkboxes for the jobs and projects they were used in, a group and a website.
- [ ] Unit tests: `itemStatus`; form parsing (`parseLines`, `parseLinks`) and validation messages.
- [ ] Tests: add an experience item, save draft, see "Draft only"; publish → "Published"; edit → "Unpublished changes"; reorder; delete with confirmation (Cancel keeps it); a duplicate project slug is refused with "Another project already uses this address."

### Task 4: Publishing, preview and the public site
- [ ] Publish updates public pages at once (`updateTag`); unpublish removes the item from public pages.
- [ ] Preview: `/admin/preview?path=…` (admin only) turns on Draft Mode and opens the page; a bar "Previewing drafts" with "Exit preview" shows on public pages while it is on.
- [ ] Tests: a published new project appears on the home page and at its address; a draft change is not visible to a signed-out visitor but is visible in preview; unpublishing removes it; `/admin/preview` signed out → login.

### Task 5: Home and About, files, CV
- [ ] Home and About form (name, role, intro, About text, email, LinkedIn, GitHub, portrait and its alt text) with the same draft/publish flow.
- [ ] Files page: current CV with "Replace CV" (PDF) and "Remove CV"; images: upload with required alt text, list with where each is used, delete unused ones. Project edit page: attach uploaded images with alt text, remove, reorder.
- [ ] Unit tests: `detectFileType(bytes)` for JPEG, PNG, WebP, PDF and a text file renamed `.jpg`.
- [ ] Tests: upload an image with alt text and attach it to a test project; a non-image `.jpg` is refused; a file over 5 MB is refused; replace the CV and download the new one; remove the CV → no "Download CV", `/cv` 404; put the CV back.

### Task 6: Messages and test runs
- [ ] Messages: newest first, unread marked, open shows the full message with a "Reply by email" link; Mark as read / unread; Delete (dialog).
- [ ] Test runs: latest 20 runs (status, environment, browsers, counts, duration, link), or "No test runs yet."
- [ ] Tests: a message sent through the contact form appears unread; open, mark read, mark unread, delete.

### Task 7: README, full suite, PR
