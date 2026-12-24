import type { Field } from "./registry";

/** The Home and About form. The CV, portrait, logo and icon files are handled separately. */
export const siteFields: Field[] = [
  { name: "name", label: "Name", kind: "text" },
  { name: "role", label: "Role", kind: "text", hint: "Shown under your name, for example: QA Engineer." },
  { name: "intro", label: "Intro", kind: "textarea", hint: "The one sentence under your name on the home page." },
  { name: "about", label: "About text", kind: "textarea" },
  { name: "email", label: "Email", kind: "text" },
  { name: "linkedinUrl", label: "LinkedIn", kind: "url" },
  { name: "githubUrl", label: "GitHub", kind: "url" },
  { name: "logoText", label: "Logo text", kind: "text", optional: true, hint: "The letters at the top left of every page, for example HF. A logo image replaces them." },
  { name: "portraitAlt", label: "Portrait description", kind: "text", hint: "Describes the photo for people who can't see it." },
];
