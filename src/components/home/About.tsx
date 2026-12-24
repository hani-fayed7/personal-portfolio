import Image from "next/image";
import type { EducationData, LanguageData, SiteSettingsData } from "@/content/schemas";
import { formatMonth } from "@/lib/format";
import { Section } from "./Section";
import { WordReveal } from "./WordReveal";

type Props = {
  site: SiteSettingsData;
  education: (EducationData & { id: string })[];
  languages: (LanguageData & { id: string })[];
};

export function About({ site, education, languages }: Props) {
  return (
    <Section id="about" title="About">
      <div className="grid gap-10 md:grid-cols-12">
        {site.portraitMediaId ? (
          <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded md:col-span-4">
            <Image
              src={`/media/${site.portraitMediaId}`}
              alt={site.portraitAlt}
              fill
              sizes="(min-width: 768px) 30vw, 90vw"
              className="object-cover"
            />
          </div>
        ) : null}
        <div className="md:col-span-7 md:col-start-6">
          <WordReveal text={site.about} className="text-xl leading-relaxed md:text-2xl md:leading-relaxed" />
          <dl className="mt-12 grid gap-8 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">Education</dt>
              {education.map((item) => (
                <dd key={item.id} className="mt-2">
                  <span className="block font-medium">{item.degree}</span>
                  <span className="block text-ink-2">{item.school}</span>
                  <span className="font-mono text-sm text-muted">{formatMonth(item.endDate)}</span>
                </dd>
              ))}
            </div>
            <div>
              <dt className="text-sm text-muted">Languages</dt>
              <dd className="mt-2">
                <ul className="space-y-1">
                  {languages.map((language) => (
                    <li key={language.id}>
                      {language.name} <span className="text-muted">({language.level.toLowerCase()})</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Section>
  );
}
