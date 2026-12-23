// A static picture of the SauceDemo suite: one square per automated test.
// Phase 4 animates it filling in. It is an illustration, never a live result.
export function SuiteGrid({ count }: { count: number }) {
  return (
    <figure className="mt-12">
      <div className="grid w-fit grid-cols-16 gap-1.5" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <span key={index} data-testid="suite-square" className="size-3.5 border-[1.5px] border-accent bg-accent/15 sm:size-5" />
        ))}
      </div>
      <figcaption className="mt-4 text-sm text-muted">An illustration of the suite&apos;s {count} tests, not a live run.</figcaption>
    </figure>
  );
}
