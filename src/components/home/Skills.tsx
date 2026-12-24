import { brandMarks } from "@/components/icons/brand-marks";
import { BrandIcon } from "@/components/icons/Icons";
import type { CertificationData, SkillData } from "@/content/schemas";
import { CertificationsCarousel } from "./CertificationsCarousel";
import { SkillHighlighter } from "./SkillHighlighter";
import { Section } from "./Section";

/** An uploaded logo, a chosen built-in one, or the built-in one matching the name. */
function SkillLogo({ skill }: { skill: SkillData }) {
  if (skill.logoMediaId) {
    // eslint-disable-next-line @next/next/no-img-element -- a small published logo; decorative next to the name
    return <img src={`/media/${skill.logoMediaId}`} alt="" width={20} height={20} className="size-5 shrink-0 object-contain" />;
  }
  const key = skill.builtinLogo ?? skill.name;
  return key && (brandMarks[key] || key === "Jam") ? <BrandIcon name={key} className="size-5 shrink-0" /> : null;
}

const groups: { group: SkillData["group"]; name: string; logos: boolean }[] = [
  { group: "languages", name: "Programming languages", logos: true },
  { group: "tools", name: "Tools", logos: true },
  { group: "practices", name: "Ways of testing", logos: false },
];

type Props = {
  skills: (SkillData & { id: string })[];
  certifications: (CertificationData & { id: string })[];
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 border-t border-grid py-8 first:border-t-0 first:pt-0 md:grid-cols-12 md:gap-10">
      <h3 className="text-xl font-bold md:col-span-3">{title}</h3>
      <div className="min-w-0 md:col-span-9">{children}</div>
    </div>
  );
}

export function Skills({ skills, certifications }: Props) {
  return (
    <Section
      id="skills"
      title="Skills"
      intro="Hover over, focus or tap a skill to see where I used it."
    >
      {groups.map(({ group, name, logos }) => {
        const items = skills.filter((skill) => skill.group === group);
        if (!items.length) return null;
        return (
          <Group key={group} title={name}>
            <ul className="grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((skill) => (
                <li
                  key={skill.id}
                  data-skill-id={skill.id}
                  data-experience-ids={skill.experienceIds.join(" ")}
                  data-project-ids={skill.projectIds.join(" ")}
                  className="flex min-h-12 min-w-0 items-center border-b border-grid text-base"
                >
                  <button
                    type="button"
                    data-skill-button=""
                    data-skill-name={skill.name}
                    aria-pressed="false"
                    className="flex min-h-12 min-w-0 flex-1 items-center gap-3 break-words py-1 text-left transition-colors hover:text-accent aria-pressed:text-accent"
                  >
                    {logos ? <SkillLogo skill={skill} /> : null}
                    {skill.name}
                  </button>
                  {skill.url ? (
                    <a
                      href={skill.url}
                      aria-label={`${skill.name} website`}
                      className="grid size-9 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-grid hover:text-accent"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                      </svg>
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </Group>
        );
      })}
      <SkillHighlighter />
      {certifications.length ? (
        <Group title="Certifications and training">
          <CertificationsCarousel certifications={certifications} />
        </Group>
      ) : null}
    </Section>
  );
}
