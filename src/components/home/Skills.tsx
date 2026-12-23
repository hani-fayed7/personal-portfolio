import type { CertificationData, SkillData } from "@/content/schemas";
import { Section } from "./Section";

const groupNames: Record<SkillData["group"], string> = {
  languages: "Programming languages",
  tools: "Tools",
  practices: "Ways of testing",
};

type Props = {
  skills: (SkillData & { id: string })[];
  certifications: (CertificationData & { id: string })[];
};

export function Skills({ skills, certifications }: Props) {
  const groups = (Object.keys(groupNames) as SkillData["group"][]).map((group) => ({
    group,
    items: skills.filter((skill) => skill.group === group),
  }));

  return (
    <Section id="skills" title="Skills">
      <div className="grid gap-12 md:grid-cols-3">
        {groups.map(({ group, items }) =>
          items.length ? (
            <div key={group}>
              <h3 className="text-xl font-bold">{groupNames[group]}</h3>
              <ul className="mt-5 flex flex-wrap gap-2">
                {items.map((skill) => (
                  <li
                    key={skill.id}
                    data-skill-id={skill.id}
                    data-experience-ids={skill.experienceIds.join(" ")}
                    data-project-ids={skill.projectIds.join(" ")}
                    className="bracketed text-base"
                  >
                    {skill.name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )}
      </div>
      {certifications.length ? (
        <div className="mt-16 border-t border-grid pt-10">
          <h3 className="text-xl font-bold">Certifications and training</h3>
          <ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-2">
            {certifications.map((certification) => (
              <li key={certification.id}>
                {certification.name}
                {certification.issuer ? <span className="text-muted"> ({certification.issuer})</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Section>
  );
}
