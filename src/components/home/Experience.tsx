import type { ExperienceData } from "@/content/schemas";
import { formatRange } from "@/lib/format";
import { Section } from "./Section";

export function Experience({ jobs }: { jobs: (ExperienceData & { id: string })[] }) {
  return (
    <Section id="experience" title="Experience">
      <ol className="relative">
        {jobs.map((job) => (
          <li
            key={job.id}
            data-experience-id={job.id}
            className="grid gap-2 md:grid-cols-[13rem_1fr] md:gap-10"
          >
            <p className="pt-1 font-mono text-sm text-muted">{formatRange(job.startDate, job.endDate)}</p>
            <div className="relative border-l border-grid pb-14 pl-7 md:pl-10">
              <span
                aria-hidden="true"
                className="absolute -left-[5px] top-2 size-[9px] border-[1.5px] border-accent bg-paper"
              />
              <h3 className="text-2xl font-bold">{job.role}</h3>
              <p className="mt-1 text-lg text-ink-2">
                {job.company}, {job.employmentType.toLowerCase()}
              </p>
              <ul className="mt-5 max-w-3xl list-disc space-y-2 pl-5 text-ink-2 marker:text-muted">
                {job.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
