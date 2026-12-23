import { brandMarks } from "@/components/icons/brand-marks";
import { BrandIcon } from "@/components/icons/Icons";
import type { CertificationData, SkillData } from "@/content/schemas";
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
    <div className="grid gap-4 border-t border-grid py-8 first:border-t-0 first:pt-0 md:grid-cols-12 md:gap-10">
      <h3 className="text-xl font-bold md:col-span-3">{title}</h3>
      <div className="md:col-span-9">{children}</div>
    </div>
  );
}

export function Skills({ skills, certifications }: Props) {
  return (
    <Section id="skills" title="Skills">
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
                  className="flex min-h-12 items-center border-b border-grid text-base"
                >
                  {skill.url ? (
                    <a
                      href={skill.url}
                      className="flex min-h-12 w-full items-center gap-3 underline-offset-4 hover:text-accent hover:underline"
                    >
                      {logos ? <SkillLogo skill={skill} /> : null}
                      {skill.name}
                    </a>
                  ) : (
                    <>
                      {logos ? <span className="mr-3 inline-flex"><SkillLogo skill={skill} /></span> : null}
                      {skill.name}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Group>
        );
      })}
      {certifications.length ? (
        <Group title="Certifications and training">
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {certifications.map((certification) => (
              <li key={certification.id} className="flex min-h-12 items-center border-b border-grid py-2">
                <span>
                  {certification.name}
                  {certification.issuer ? <span className="text-muted"> ({certification.issuer})</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </Group>
      ) : null}
    </Section>
  );
}
