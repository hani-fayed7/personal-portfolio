export function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t border-grid">
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-6 md:grid-cols-12">
          <h2 id={`${id}-title`} className="text-4xl font-bold tracking-tight md:col-span-4 md:text-5xl">
            {title}
          </h2>
          {intro ? <div className="max-w-xl text-lg text-ink-2 md:col-span-7 md:col-start-6">{intro}</div> : null}
        </div>
        <div className="mt-12 md:mt-16">{children}</div>
      </div>
    </section>
  );
}
