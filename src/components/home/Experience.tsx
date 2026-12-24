import type { ExperienceData } from "@/content/schemas";
import { formatRange } from "@/lib/format";
import { Section } from "./Section";
import { Timeline } from "./Timeline";

export function Experience({ jobs }: { jobs: (ExperienceData & { id: string })[] }) {
  return (
    <Section id="experience" title="Experience">
      <Timeline className="relative">
        {jobs.map((job) => (
          <li key={job.id} data-job="" data-experience-id={job.id} data-experience-name={job.company} className="grid gap-2 md:grid-cols-[13rem_1fr] md:gap-10">
            <p className="pt-1 font-mono text-sm text-muted">{formatRange(job.startDate, job.endDate)}</p>
            <div data-job-track="" className="relative border-l border-grid pb-14 pl-7 md:pl-10">
              <span
                aria-hidden="true"
                data-timeline-line=""
                className="absolute -left-px top-0 h-full w-[2px] origin-top bg-accent"
                style={{ transform: "scaleY(0)" }}
              />
              <span
                aria-hidden="true"
                data-job-marker=""
                data-reached="false"
                className="absolute -left-[7px] top-1.5 grid size-[13px] place-items-center border-[1.5px] border-accent bg-paper text-paper transition-colors duration-300 data-[reached=true]:bg-accent"
              >
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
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
      </Timeline>
    </Section>
  );
}
