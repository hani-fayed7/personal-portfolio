// The 3D hero's still version for phones and narrow screens: the same blueprint browser
// window as a line drawing. Decorative and hidden from screen readers.
export function BlueprintStill() {
  return (
    <svg
      data-blueprint-still=""
      aria-hidden="true"
      viewBox="0 0 360 240"
      fill="none"
      className="mt-12 w-full max-w-sm text-accent lg:hidden"
      strokeWidth="1.5"
      stroke="currentColor"
    >
      <g transform="skewY(-4) translate(0 18)">
        <rect x="8" y="8" width="344" height="200" opacity="0.5" transform="translate(6 6)" />
        <rect x="8" y="8" width="344" height="200" />
        <line x1="8" y1="36" x2="352" y2="36" />
        {[24, 40, 56].map((cx) => (
          <circle key={cx} cx={cx} cy="22" r="5" />
        ))}
        <rect x="88" y="15" width="180" height="14" opacity="0.5" />
        {[0, 1, 2, 3].map((row) => (
          <g key={row} transform={`translate(30 ${58 + row * 36})`}>
            <rect width="16" height="16" />
            <path d="M3 8l4 4 7-9" />
            <line x1="28" y1="8" x2={150 - row * 18} y2="8" opacity="0.5" />
          </g>
        ))}
        <rect x="244" y="54" width="84" height="134" opacity="0.5" />
        {[0, 1, 2, 3].map((bar) => (
          <rect key={bar} x={256 + bar * 18} y={178 - (34 + ((bar * 37) % 5) * 14)} width="10" height={34 + ((bar * 37) % 5) * 14} />
        ))}
      </g>
    </svg>
  );
}
