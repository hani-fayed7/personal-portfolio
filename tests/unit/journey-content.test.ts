import { describe, expect, it } from "vitest";
import { makeJourney } from "@/components/journey/content";
import { ExperienceData, ProjectData } from "@/content/schemas";
import { cvContent } from "@/db/seed/cv-content";

const rows = <T>(items: { id: string; data: T }[]) => items.map((item) => ({ id: item.id, ...item.data }));
const cv = () => ({
  site: { ...cvContent.site, cvMediaId: null, portraitMediaId: null },
  jobs: rows(cvContent.experiences),
  projects: rows(cvContent.projects),
  skills: rows(cvContent.skills),
  certifications: rows(cvContent.certifications),
  education: rows(cvContent.education),
  languages: rows(cvContent.languages),
});
const stopFor = (journey: ReturnType<typeof makeJourney>, title: string) => journey.stops.find((stop) => stop.title === title)!;

describe("the stops of the journey", () => {
  it("has one stop for every job and project, in order", () => {
    expect(makeJourney(cv()).stops.map((stop) => stop.title)).toEqual([
      "Hani Fayed",
      "About me",
      "Cube Holdings",
      "PixaTeq",
      "Geobaco Offshore Sal.",
      "Xpertbot",
      "Integrated Digital Systems (IDS)",
      "Skills",
      "Certifications and training",
      "SauceDemo Test Automation",
      "Healthcare Company Careers Portal",
      "W.E R.E.S.C.U.E Robot",
      "Contact me",
    ]);
  });

  it("makes a long name smaller, so it fits where today's name fits", () => {
    const fit = (name: string) => makeJourney({ ...cv(), site: { ...cv().site, name } }).fit;
    expect(fit("Hani Fayed")).toBe(1);
    expect(fit("Sam Reed")).toBe(1);
    expect(fit("Hani M. Fayed")).toBeCloseTo(0.787, 2);
    expect(fit("Alexandria Montgomery-Featherstone")).toBeLessThan(0.4);
    // Letters from another alphabet count as wide ones.
    expect(fit("هاني فايد")).toBeGreaterThan(0.6);
  });

  it("carries the description of the portrait", () => {
    const data = cv();
    const about = (site: typeof data.site) => makeJourney({ ...data, site }).stops[1];
    expect(about({ ...data.site, portraitMediaId: "p1" as never }).imageAlt).toBe(data.site.portraitAlt);
    expect(about(data.site).imageAlt).toBeUndefined();
  });

  it("names what a sheet shows, so it can be found again after a change", () => {
    const { stops } = makeJourney(cv());
    const ids = stops.flatMap((stop) => stop.more?.id ?? []);
    expect(ids).toContain(cv().projects[0].id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("follows the dashboard's order, with featured projects first", () => {
    const data = cv();
    data.jobs.reverse();
    data.projects.reverse();
    const titles = makeJourney(data).stops.map((stop) => stop.title);
    expect(titles[2]).toBe("Integrated Digital Systems (IDS)");
    expect(titles.slice(9, 12)).toEqual(["SauceDemo Test Automation", "W.E R.E.S.C.U.E Robot", "Healthcare Company Careers Portal"]);
  });

  it("gives today's jobs and projects their own object, also after a new name", () => {
    const data = cv();
    data.jobs[0].company = "A new company name";
    data.projects[2].title = "Robot";
    data.projects[2].slug = "robot";
    const journey = makeJourney(data);
    expect(stopFor(journey, "A new company name").kind).toBe("payment");
    expect(stopFor(journey, "Robot").kind).toBe("robot");
    expect(stopFor(journey, "Geobaco Offshore Sal.").kind).toBe("migration");
  });

  it("uses the object chosen in the dashboard", () => {
    const data = cv();
    data.jobs[0].object = "login";
    data.projects[0].object = "general";
    const journey = makeJourney(data);
    expect(stopFor(journey, "Cube Holdings").kind).toBe("login");
    expect(stopFor(journey, "SauceDemo Test Automation").kind).toBe("general");
  });

  it("gives a new job without a choice the general object", () => {
    const data = cv();
    data.jobs.push({ ...data.jobs[0], id: "new", company: "New", object: "" }, { ...data.jobs[0], id: "newer", company: "Newer" });
    const journey = makeJourney(data);
    expect(stopFor(journey, "New").kind).toBe("general");
    expect(stopFor(journey, "Newer").kind).toBe("general");
  });

  it("leaves out stops that would be empty", () => {
    const journey = makeJourney({ ...cv(), jobs: [], projects: [], skills: [], certifications: [], education: [], languages: [] });
    expect(journey.stops.map((stop) => stop.kind)).toEqual(["opening", "about", "contact"]);
    expect(journey.stops[1].facts).toEqual([]);
  });

  it("gives every stop its own address, and each part of the menu a fixed one", () => {
    const data = cv();
    data.projects[1].slug = "contact"; // allowed as a project address
    const ids = makeJourney(data).stops.map((stop) => stop.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["top", "about", "experience", "skills", "projects", "contact"]) expect(ids).toContain(id);
  });

  it("links a project to its own page", () => {
    expect(stopFor(makeJourney(cv()), "W.E R.E.S.C.U.E Robot").more?.href).toBe("/fly/projects/we-rescue-robot");
  });

  it("carries uploaded skill logos, websites, and certificate pictures and links", () => {
    const data = cv();
    data.skills[0].logoMediaId = "logo-1";
    data.skills[1].builtinLogo = "";
    Object.assign(data.certifications[0], { url: "https://example.com/c", imageMediaId: "cert-1" });
    const journey = makeJourney(data);
    const [python, java] = stopFor(journey, "Skills").skills!;
    expect(python).toMatchObject({ name: "Python", image: "/media/logo-1", url: "https://www.python.org/", usedAt: ["Xpertbot", "W.E R.E.S.C.U.E Robot"] });
    expect(java).toMatchObject({ name: "Java", logo: null, image: null });
    expect(stopFor(journey, "Certifications and training").certificates![0]).toMatchObject({ url: "https://example.com/c", image: "/media/cert-1" });
  });

  it("does not name the healthcare company, and has no phone number or location", () => {
    const all = JSON.stringify(makeJourney(cv()));
    expect(all).not.toMatch(/bupa|talentera|bayt/i);
    expect(all).not.toMatch(/\+\d{3}[\s-]?\d{6,}/);
    expect(all).not.toMatch(/lebanon/i);
  });
});

describe("the 3D object field", () => {
  const job = cvContent.experiences[0].data;
  const project = cvContent.projects[0].data;
  it("may be missing or not chosen", () => {
    expect(ExperienceData.parse(job).object).toBeUndefined();
    expect(ProjectData.parse({ ...project, object: "" }).object).toBe("");
  });
  it("only takes objects that exist", () => {
    expect(ExperienceData.parse({ ...job, object: "robot" }).object).toBe("robot");
    expect(ExperienceData.safeParse({ ...job, object: "spaceship" }).success).toBe(false);
  });
});
