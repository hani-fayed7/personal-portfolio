import type { ReactNode } from "react";
import { brandMarks, jamLayers } from "@/components/icons/brand-marks";

// A sign for every skill, shown in the pill that is thrown in and, among all the skills, as
// what a skill turns into under the pointer. A tool or a language has its logo: one of the
// site's own set, or one uploaded on the dashboard. A practice ("exploratory testing") has no
// logo, so it gets a small drawn sign. Those signs are this prototype's own drawings, for the
// designer to judge.

export type Skill = {
  name: string;
  group: "languages" | "tools" | "practices";
  /** The name of one of the site's own logos, or null. */
  logo: string | null;
  /** The address of a logo uploaded on the dashboard, which wins, or null. */
  image: string | null;
};

/** The drawn signs, tried in this order; the last one is for anything else. */
const SIGNS: { key: string; test: RegExp; shapes: ReactNode }[] = [
  {
    key: "again",
    test: /regression|retest/,
    shapes: (
      <>
        <path d="M20 12a8 8 0 0 1-13.7 5.7M4 12a8 8 0 0 1 13.7-5.7" />
        <path d="M17.6 2.6v3.8h-3.8M6.4 21.4v-3.8h3.8" />
      </>
    ),
  },
  {
    key: "joined",
    test: /integration/,
    shapes: (
      <>
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </>
    ),
  },
  {
    key: "compass",
    test: /explor/,
    shapes: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5z" />
      </>
    ),
  },
  {
    key: "braces",
    test: /\bapi\b/,
    shapes: (
      <>
        <path d="M8.5 4C6.6 4 6 5 6 6.6v2.9C6 11 5 12 4 12c1 0 2 1 2 2.5v2.9C6 19 6.6 20 8.5 20" />
        <path d="M15.5 4c1.9 0 2.5 1 2.5 2.6v2.9c0 1.5 1 2.5 2 2.5-1 0-2 1-2 2.5v2.9c0 1.6-.6 2.6-2.5 2.6" />
      </>
    ),
  },
  {
    key: "person",
    test: /\buat\b|acceptance|\buser\b/,
    shapes: (
      <>
        <circle cx="12" cy="8" r="3.7" />
        <path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0" />
      </>
    ),
  },
  {
    key: "done",
    test: /functional/,
    shapes: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12.4 2.8 2.8L16 9.6" />
      </>
    ),
  },
  { key: "spark", test: /./, shapes: <path d="M12 3.4c.6 4.7 3.4 7.5 8.1 8.6-4.7 1.1-7.5 3.9-8.1 8.6-.6-4.7-3.4-7.5-8.1-8.6 4.7-1.1 7.5-3.9 8.1-8.6z" /> },
];

const drawn = (skill: Skill) => SIGNS.find((sign) => sign.test.test(skill.name.toLowerCase())) ?? SIGNS[SIGNS.length - 1];

/** The filter that lets a word melt into its sign: whatever is blurred inside it gets a firm edge again, so two blurred shapes that overlap run into one. */
export function Melt() {
  return (
    <svg className="fx-signs" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        {/* The id starts with "fx-": Next keeps other pages mounted, so ids must not repeat. */}
        <filter id="fx-melt" x="-100%" y="-60%" width="300%" height="220%" colorInterpolationFilters="sRGB">
          {/* A table, not a multiplication: it can never give more than full opacity, which Safari would turn into wrong colours. */}
          <feComponentTransfer in="SourceGraphic">
            <feFuncA type="table" tableValues="0 0 0 0 0 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1" />
          </feComponentTransfer>
        </filter>
      </defs>
    </svg>
  );
}

/** One skill's sign, in the colour of the text around it. Each is drawn in full where it stands
    (not pointed at from one shared drawing), because the magnifier's copy of the page cannot follow such a pointer. */
export function Sign({ skill }: { skill: Skill }) {
  if (skill.image) {
    // An uploaded logo is a picture of any kind and size; the browser fits it.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="fx-logo" src={skill.image} alt="" />;
  }
  if (skill.logo === "Jam") {
    // Jam's strawberry: its body is cut out in the colour behind it.
    return (
      <svg className="fx-logo" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        {jamLayers.map((layer, index) => (
          <path key={index} d={layer.d} style={{ fill: layer.cutout ? "var(--cut, var(--paper))" : "currentColor" }} />
        ))}
      </svg>
    );
  }
  const logo = skill.logo ? brandMarks[skill.logo] : null;
  if (logo) {
    return (
      <svg className="fx-logo" viewBox={logo.viewBox} aria-hidden="true" focusable="false" fill="currentColor">
        <path d={logo.d} />
      </svg>
    );
  }
  return (
    <svg className="fx-logo" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {drawn(skill).shapes}
    </svg>
  );
}
