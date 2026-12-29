import Link from "next/link";
import { BrandIcon } from "@/components/icons/Icons";
import type { Journey, Stop, StopCertificate, StopSkill } from "./content";
import { followGuide, isPlainClick } from "./guide";

// The text of every stop: normal HTML that the server sends, readable before the 3D is there.

/** A picture of the stop's object, for the still version (made by scripts/journey-pictures.mts). */
export function StillPicture({ stop }: { stop: Stop }) {
  if (stop.kind === "opening") return null;
  return (
    <div className="journey-still" data-still="">
      {stop.kind === "about" ? (
        stop.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- the uploaded portrait, already the right size for this frame
          <img src={stop.image} alt={stop.imageAlt ?? ""} loading="lazy" />
        ) : null
      ) : (
        (["light", "dark"] as const).map((theme) => (
          // eslint-disable-next-line @next/next/no-img-element -- small files made for this frame
          <img key={theme} src={`/journey/${stop.kind}-${theme}.webp`} alt="" width={720} height={540} loading="lazy" data-for={theme} />
        ))
      )}
    </div>
  );
}

function SkillLogo({ skill }: { skill: StopSkill }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small uploaded logo; decorative next to the name
  if (skill.image) return <img src={skill.image} alt="" className="size-4 shrink-0 object-contain" />;
  return skill.logo ? <BrandIcon name={skill.logo} className="size-4 shrink-0" /> : null;
}

/** Where a tool was used, with its website, or that it is not linked to a job or project. */
function SkillUse({ stop, picked }: { stop: Stop; picked: string | null }) {
  const skill = stop.skills?.find((item) => item.id === picked);
  return (
    <div className="journey-used">
      <p role="status">{skill ? (skill.usedAt.length ? `${skill.name}: ${skill.usedAt.join(", ")}.` : `${skill.name} is a skill I have outside the jobs and projects here.`) : stop.text}</p>
      {skill?.url ? <a href={skill.url}>{skill.name}&apos;s website</a> : null}
    </div>
  );
}

/** The name opens the picture of the certificate, or else the place where it can be checked. */
function Certificate({ item }: { item: StopCertificate }) {
  const target = item.image ?? item.url;
  return (
    <li className="journey-certificate">
      {target ? <a href={target}>{item.name}</a> : item.name}
      {item.issuer ? `, ${item.issuer}` : ""}
      {item.image && item.url ? (
        <>
          {" "}
          (<a href={item.url}>Check it online</a>)
        </>
      ) : null}
    </li>
  );
}

type PanelProps = {
  stop: Stop;
  journey: Journey;
  picked: string | null;
  caught: boolean;
  moving: boolean;
  onPick: (id: string) => void;
  onOpen: () => void;
};

export function Panel({ stop, journey, picked, caught, moving, onPick, onOpen }: PanelProps) {
  const id = `${stop.id}-title`;
  if (stop.kind === "opening")
    return (
      <>
        <h1 id={id} tabIndex={-1}>
          {stop.title}
        </h1>
        <p className="journey-role">{stop.meta}</p>
        <div className="journey-body">
          <p data-intro="">{stop.text}</p>
          <p className="journey-actions">
            <Link href="/fly/contact" className="site-button" onClick={(event) => followGuide(event, "contact")}>
              Contact me
            </Link>
            {journey.hasCv ? (
              <a href="/cv" className="site-button" data-quiet="">
                Download my CV
              </a>
            ) : null}
          </p>
          {moving ? <p className="journey-hint">Scroll to follow the bug.</p> : null}
        </div>
      </>
    );
  if (stop.kind === "contact")
    return (
      <>
        <h2 id={id} tabIndex={-1}>
          {caught ? "You caught it" : stop.title}
        </h2>
        <div className="journey-body">
          <p>{caught ? "I do this for a living. Tell me what you're building." : stop.text}</p>
          <p className="journey-actions">
            <Link href="/fly/contact" className="site-button">
              Send a message
            </Link>
            <a href={`mailto:${journey.email}`} className="site-button" data-quiet="">
              {journey.email}
            </a>
          </p>
          <p className="journey-links">
            <a href={journey.linkedin}>LinkedIn</a>
            <a href={journey.github}>GitHub</a>
            {journey.hasCv ? <a href="/cv">Download my CV</a> : null}
          </p>
        </div>
      </>
    );
  return (
    <>
      <h2 id={id} tabIndex={-1}>
        {stop.title}
      </h2>
      {/* The 3D world is hidden from screen readers, so what the portrait shows is said here. */}
      {moving && stop.imageAlt ? <span role="img" aria-label={stop.imageAlt} className="sr-only" /> : null}
      {stop.meta ? <p className="journey-meta">{stop.meta}</p> : null}
      {stop.skills ? <SkillUse stop={stop} picked={picked} /> : null}
      <div className="journey-body">
        {stop.text && !stop.skills ? <p>{stop.text}</p> : null}
        {stop.facts?.length ? (
          <dl>
            {stop.facts.map((fact) => (
              <div key={fact.term}>
                <dt>{fact.term}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {stop.points?.length ? (
          <ul className="journey-points">
            {stop.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
        {stop.certificates ? (
          <ul className="journey-points">
            {stop.certificates.map((item) => (
              <Certificate key={item.id} item={item} />
            ))}
          </ul>
        ) : null}
        {stop.skills ? (
          <ul className="journey-skills">
            {stop.skills.map((skill) => (
              <li key={skill.id}>
                <button type="button" aria-pressed={picked === skill.id} onClick={() => onPick(skill.id)}>
                  <SkillLogo skill={skill} />
                  {skill.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {stop.more ? (
          <p className="journey-actions">
            {stop.more.href ? (
              <Link
                href={stop.more.href}
                className="site-button"
                data-opens=""
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  event.preventDefault();
                  onOpen();
                }}
              >
                {stop.more.label}
              </Link>
            ) : (
              <button type="button" className="site-button" data-quiet="" data-opens="" onClick={onOpen}>
                {stop.more.label}
              </button>
            )}
          </p>
        ) : null}
      </div>
    </>
  );
}
