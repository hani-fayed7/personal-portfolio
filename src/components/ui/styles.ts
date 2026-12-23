// One look for every button and field on the site and in the dashboard.
// Each control changes on hover, shows a focus ring for keyboard users and
// dims when disabled.

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50";

export const button = {
  primary: `${base} bg-ink text-paper hover:bg-accent active:bg-accent/90`,
  secondary: `${base} border border-ink/20 bg-paper text-ink hover:border-ink/60 hover:bg-grid active:bg-grid/70`,
  danger: `${base} border border-fail/50 bg-paper text-fail hover:border-fail hover:bg-fail hover:text-paper`,
  /** Filled red, for the final confirmation of a delete. */
  dangerSolid: `${base} bg-fail text-paper hover:bg-fail/85 active:bg-fail/75`,
  quiet: `${base} px-3 text-ink-2 hover:bg-grid hover:text-ink`,
  large: "min-h-13 px-7 text-base",
};

export const field = {
  input:
    "block w-full rounded-lg border border-ink/15 bg-paper px-4 py-3 text-base text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-muted hover:border-ink/35 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15 aria-[invalid=true]:border-fail aria-[invalid=true]:ring-fail/15",
  label: "block text-sm font-medium text-ink",
  hint: "mt-1 text-sm text-muted",
  error: "mt-2 flex items-start gap-1.5 text-sm text-fail",
  checkbox: "size-5 shrink-0 rounded border-ink/30 accent-[var(--accent)]",
};

export const message = {
  success: "flex items-start gap-3 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-ink",
  error: "flex items-start gap-3 rounded-lg border border-fail/40 bg-fail/5 px-4 py-3 text-sm text-fail",
};

/** A text link that underlines on hover. */
export const textLink = "underline-offset-4 transition-colors hover:text-accent hover:underline";
