import { brandMarks } from "./brand-marks";

type IconProps = { className?: string };

/** A tool's logo in the current text colour, or a plain mark when there is no logo. */
export function BrandIcon({ name, className = "size-5" }: IconProps & { name: string }) {
  if (name === "Jam") return <RecordIcon className={className} />;
  const mark = brandMarks[name];
  if (!mark) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
        <rect x="7" y="7" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox={mark.viewBox} aria-hidden="true" className={className} fill="currentColor">
      <path d={mark.d} />
    </svg>
  );
}

/** Jam is a bug-reporting screen recorder; it has no logo in the free icon sets, so a record symbol stands in. */
export function RecordIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function MailIcon({ className = "size-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="2.5" y="5" width="19" height="14" rx="1.5" />
      <path d="m3 6 9 7 9-7" />
    </svg>
  );
}
