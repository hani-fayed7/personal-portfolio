import { brandMarks, jamLayers } from "./brand-marks";

type IconProps = { className?: string };

/** A tool's logo in the current text colour, or a plain mark when there is no logo. */
export function BrandIcon({ name, className = "size-5" }: IconProps & { name: string }) {
  if (name === "Jam") return <JamIcon className={className} />;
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

/** Jam's strawberry in one colour: the body is cut out in the page colour. */
function JamIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      {jamLayers.map((layer, index) => (
        <path key={index} d={layer.d} fill={layer.cutout ? "var(--paper)" : "currentColor"} />
      ))}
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
