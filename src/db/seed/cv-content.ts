import type {
  CertificationData,
  EducationData,
  ExperienceData,
  LanguageData,
  ProjectData,
  SiteSettingsData,
  SkillData,
} from "@/content/schemas";

// Starting content, taken from Hani's CV. Changes after the first load are made
// in the admin dashboard, not here. Rules: no phone number, the site email
// (info@hanifayed.me) instead of the CV's, and the healthcare company unnamed.

type Item<T> = { id: string; data: T };

const job = {
  cube: "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0001",
  pixateq: "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0002",
  geobaco: "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0003",
  xpertbot: "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0004",
  ids: "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0005",
};

const project = {
  saucedemo: "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0001",
  careers: "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0002",
  robot: "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0003",
};

const experiences: Item<ExperienceData>[] = [
  {
    id: job.cube,
    data: {
      company: "Cube Holdings",
      role: "QA Engineer",
      employmentType: "Full time",
      startDate: "2026-11",
      endDate: null,
      bullets: [
        "Test a payment aggregator platform through functional, regression, integration and exploratory testing.",
        "Test APIs with Postman, alongside web testing.",
        "Review feature specifications to find gaps, edge cases and open questions before testing starts.",
        "Prepare feature analyses and test plans, then design, write and execute detailed test cases.",
        "Report and track bugs and enhancements in Azure DevOps, using Jam for screen recordings and clear reproduction steps.",
        "Investigate failures independently to isolate the root cause, using logs, data and API traces.",
        "Work with developers to clarify issues and verify fixes.",
        "Provide L1 support by triaging and escalating reported issues.",
      ],
    },
  },
  {
    id: job.pixateq,
    data: {
      company: "PixaTeq",
      role: "QA Automation Engineer",
      employmentType: "Freelance",
      startDate: "2026-09",
      endDate: null,
      bullets: [
        "Lead QA automation for client software products across mobile apps, admin portals and APIs.",
        "Use AI tools (Claude Code) to speed up test design and automation.",
        "Design test cases in Jira, linked to their requirements.",
        "Build automated test suites with Postman, Playwright and Appium.",
        "Manage test code with Git and GitHub, set up a Docker test environment, and build CI pipelines with GitHub Actions.",
        "Report bugs with clear steps and evidence.",
      ],
    },
  },
  {
    id: job.geobaco,
    data: {
      company: "Geobaco Offshore Sal.",
      role: "Software QA Engineer",
      employmentType: "Consultant",
      startDate: "2024-12",
      endDate: "2026-08",
      bullets: [
        "Conducted system and functional testing for ERP implementation, ensuring stability, accuracy, and business alignment.",
        "Designed and executed test cases, test scenarios, and UAT support, identifying issues and improvement opportunities.",
        "Prepared and validated large datasets for migration, improving data accuracy by 60% and minimizing data-related issues during system transition.",
        "Configured ERP modules, print layouts, reports, and predefined system settings using administrative privileges, enhancing system usability and reducing user-reported issues by 50%.",
        "Collaborated with external solution providers and internal stakeholders to clarify requirements and resolve defects, accelerating issue resolution time by 35%.",
        "Ensured the ERP system met company standards before and after system launch.",
        "Delivered user training sessions and provided ongoing system support, increasing user adoption by 50% and reducing operational disruptions during rollout.",
      ],
    },
  },
  {
    id: job.xpertbot,
    data: {
      company: "Xpertbot",
      role: "Quality Assurance Engineer",
      employmentType: "Intern",
      startDate: "2024-10",
      endDate: "2025-03",
      bullets: [
        "Assisted in project onboarding, scope understanding, and Azure DevOps setup.",
        "Created test plans for functional, API (Postman), and UI testing for mobile and web app.",
        "Tracked and reported bugs in Azure DevOps with detailed documentation.",
        "Automated test cases using Selenium/PyTest for key functionalities like user authentication.",
      ],
    },
  },
  {
    id: job.ids,
    data: {
      company: "Integrated Digital Systems (IDS)",
      role: "Full-Stack .NET Developer",
      employmentType: "Intern",
      startDate: "2023-08",
      endDate: "2023-10",
      bullets: [
        "Developed a Meeting Room Booking System using ASP.NET Core, MySQL, and jQuery.",
        "Built RESTful APIs in .NET Core with interactive documentation via Swagger UI.",
        "Created responsive interfaces using HTML, CSS, and JavaScript.",
      ],
    },
  },
];

/** Project images are attached by the seed script once the photos are copied in. */
const projects: Item<ProjectData>[] = [
  {
    id: project.saucedemo,
    data: {
      slug: "saucedemo-test-automation",
      title: "SauceDemo Test Automation",
      summary:
        "End-to-end test automation for the SauceDemo e-commerce website, built with Playwright and TypeScript: 64 automated tests across login, products, cart, checkout and navigation, plus full purchase flows, run on three browsers.",
      featured: true,
      tools: ["Playwright", "TypeScript", "Jira", "Git", "GitHub"],
      problem:
        "Cover the SauceDemo e-commerce website end to end: login, products, cart, checkout and navigation, plus full purchase flows, on three browsers.",
      approach:
        "Built the suite with the Page Object Model across 7 page objects, kept test data in a separate JSON file, and linked each automated test to a test case in Jira.",
      findings:
        "Tested each of the site's test accounts and found 16 defects, recorded as expected-failure tests in the test report.",
      highlights: [
        "Wrote 64 automated tests, each linked to a test case in Jira.",
        "Covered login, product sorting, the cart, checkout form validation, order totals and tax, and the navigation menu.",
        "Automated 5 end-to-end purchase flows, from login through checkout to order confirmation.",
        "Tested each of the site's test accounts, found 16 defects, and recorded them as expected-failure tests in the test report.",
        "Used the Page Object Model across 7 page objects and kept test data in a separate JSON file.",
        "Ran the tests on Chromium, Firefox and WebKit, with HTML test reports, and resolved timing issues to keep the suite stable.",
        "Managed the code with Git and GitHub using feature branches and pull requests.",
      ],
      links: [{ label: "GitHub repository", url: "https://github.com/hani-fayed7/saucedemo" }],
      images: [],
    },
  },
  {
    id: project.careers,
    data: {
      slug: "healthcare-careers-portal",
      title: "Healthcare Company Careers Portal",
      summary:
        "End-to-end test automation for the job application flow on a healthcare company's careers portal, built with Playwright and TypeScript as a technical assessment.",
      featured: false,
      tools: ["Playwright", "TypeScript", "Claude Code", "Git", "GitHub"],
      problem:
        "Automate the job application flow on a live careers portal: login, job search, applying, checking the application and withdrawing it, without harming the live site.",
      approach:
        "Built the framework with the Page Object Model, fixtures and test data in separate JSON files. Login sessions are saved and reused, so the reCAPTCHA and email code are done only once and never bypassed. A dry-run mode, automatic withdrawal and no automatic retries keep the tests safe on the live site.",
      findings: "",
      highlights: [
        "Built the framework with the Page Object Model, fixtures and test data in separate JSON files.",
        "Added login tests for unknown accounts and empty fields.",
        "Saved and reused login sessions so the reCAPTCHA and email code are done only once, never bypassed.",
        "Set up the tests to run on Chromium, Firefox and WebKit.",
        "Made the tests safe for a live site, with a dry-run mode, automatic withdrawal and no automatic retries.",
        "Wrote a test automation plan covering the whole careers portal.",
        "Used Claude Code to speed up development, and managed the code with Git and GitHub.",
      ],
      links: [
        { label: "GitHub repository", url: "https://github.com/hani-fayed7/Careers-Portal-Automation" },
      ],
      images: [],
    },
  },
  {
    id: project.robot,
    data: {
      slug: "we-rescue-robot",
      title: "W.E R.E.S.C.U.E Robot",
      summary:
        "University final year project: a disaster recovery robot that creates its own network to enable communication and navigation in inaccessible areas, built by a team of 4 on a strict $500 budget.",
      featured: false,
      tools: ["C++", "ESP32", "Raspberry Pi 4", "Python", "YOLOv7", "HTML", "CSS", "JavaScript"],
      problem:
        "Enable communication and navigation in inaccessible areas after a disaster, while keeping to a strict $500 budget.",
      approach:
        "Co-engineered and developed the system in a team of 4. ESP32 microcontrollers create a mesh network and send live streaming data to an ESP32 web server, and a Raspberry Pi 4 handles system integration, real-time mapping and data processing.",
      findings:
        "Achieved 1st place at the D.A.R.E Universities Robotics Competition hosted by LAU School of Engineering.",
      highlights: [
        "Programmed ESP32 microcontrollers using C++ to enable the creation of a mesh network and sending live streaming data that is displayed on the ESP32 web-server.",
        "Built the ESP32 web-server interface using HTML, CSS, and JavaScript for remote monitoring and robot control.",
        "Developed Python scripts on Raspberry Pi 4 for system integration, real-time mapping, and advanced data processing.",
        "Retrained the YOLOv7 object detection model for real-time detection of humans in danger.",
        "Achieved 1st place at D.A.R.E Universities Robotics Competition hosted by LAU School of Engineering.",
      ],
      links: [],
      images: [],
    },
  },
];

let skillCounter = 0;
/** Official websites, linked from each tool and language on the site. */
const skillUrls: Record<string, string> = {
  Python: "https://www.python.org/",
  Java: "https://dev.java/",
  JavaScript: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
  TypeScript: "https://www.typescriptlang.org/",
  Playwright: "https://playwright.dev/",
  Postman: "https://www.postman.com/",
  Appium: "https://appium.io/",
  Selenium: "https://www.selenium.dev/",
  Docker: "https://www.docker.com/",
  Git: "https://git-scm.com/",
  GitHub: "https://github.com/",
  Jira: "https://www.atlassian.com/software/jira",
  "Azure DevOps": "https://azure.microsoft.com/en-us/products/devops",
  ClickUp: "https://clickup.com/",
  Jam: "https://jam.dev/",
  "Claude Code": "https://claude.com/product/claude-code"
};

const skill = (
  name: string,
  group: SkillData["group"],
  experienceIds: string[] = [],
  projectIds: string[] = [],
): Item<SkillData> => {
  skillCounter += 1;
  const url = skillUrls[name];
  return {
    id: `9a1f4c62-3d8b-4e0a-b7c5-1e6f2d8a${String(skillCounter).padStart(4, "0")}`,
    data: { name, group, experienceIds, projectIds, ...(url ? { url } : {}) },
  };
};

const skills: Item<SkillData>[] = [
  skill("Python", "languages", [job.xpertbot], [project.robot]),
  skill("Java", "languages"),
  skill("JavaScript", "languages", [job.ids], [project.robot]),
  skill("TypeScript", "languages", [], [project.saucedemo, project.careers]),
  skill("Playwright", "tools", [job.pixateq], [project.saucedemo, project.careers]),
  skill("Postman", "tools", [job.cube, job.pixateq, job.xpertbot]),
  skill("Appium", "tools", [job.pixateq]),
  skill("Selenium", "tools", [job.xpertbot]),
  skill("Docker", "tools", [job.pixateq]),
  skill("Git", "tools", [job.pixateq], [project.saucedemo, project.careers]),
  skill("GitHub", "tools", [job.pixateq], [project.saucedemo, project.careers]),
  skill("Jira", "tools", [job.pixateq], [project.saucedemo]),
  skill("Azure DevOps", "tools", [job.cube, job.xpertbot]),
  skill("ClickUp", "tools"),
  skill("Jam", "tools", [job.cube]),
  skill("Claude Code", "tools", [job.pixateq], [project.careers]),
  skill("Functional testing", "practices", [job.cube, job.geobaco, job.xpertbot]),
  skill("Regression testing", "practices", [job.cube]),
  skill("Integration testing", "practices", [job.cube]),
  skill("Exploratory testing", "practices", [job.cube]),
  skill("API testing", "practices", [job.cube, job.pixateq, job.xpertbot]),
  skill("UAT support", "practices", [job.geobaco]),
];

const certifications: Item<CertificationData>[] = [
  { name: "Docker Foundations Professional Certificate" },
  { name: "API Testing Foundations", issuer: "LinkedIn" },
  { name: "Agile Testing", issuer: "LinkedIn" },
  { name: "CQL QA Automation Training" },
  { name: "Cisco Certified IT-Essentials" },
].map((data, index) => ({
  id: `c4e8b2d0-5f1a-4b6c-9e3d-7a2b5c8d${String(index + 1).padStart(4, "0")}`,
  data,
}));

const education: Item<EducationData>[] = [
  {
    id: "e1b7d3a9-2c4f-4e8a-b6d1-3f9a5c7e0001",
    data: {
      school: "Beirut Arab University",
      degree: "Bachelor of Engineering (BE), Computer Engineering",
      endDate: "2024-12",
    },
  },
];

const languages: Item<LanguageData>[] = [
  { name: "Arabic", level: "Native" },
  { name: "English", level: "Fluent" },
  { name: "French", level: "Intermediate" },
].map((data, index) => ({
  id: `a3c9e1f7-8b2d-4a6e-9c0f-5d7b3e1a${String(index + 1).padStart(4, "0")}`,
  data,
}));

/** Media ids are filled in by the seed script after copying the files. */
const site: Omit<SiteSettingsData, "cvMediaId" | "portraitMediaId"> = {
  name: "Hani Fayed",
  role: "QA Engineer",
  intro:
    "I test web, mobile and API products, and build automated test suites that catch problems before release.",
  about:
    "I'm a QA engineer with 2 years of experience. I test web and mobile apps and APIs through functional, regression, integration and exploratory testing, and I build automated test suites with Playwright, Postman and Appium. I review specifications before testing starts, investigate failures down to the root cause, and report bugs with clear steps and evidence. I studied computer engineering at Beirut Arab University.",
  email: "info@hanifayed.me",
  linkedinUrl: "https://www.linkedin.com/in/hani-fayed/",
  githubUrl: "https://github.com/hani-fayed7",
  portraitAlt: "Hani Fayed in a denim jacket, with green mountains in the background",
};

export const cvContent = {
  experiences,
  projects,
  skills,
  certifications,
  education,
  languages,
  site,
};

/** Files copied from SEED_ASSETS_DIR when it is set. */
export const seedFiles = {
  portrait: { fileName: "portrait.jpg", mimeType: "image/jpeg" },
  cv: { fileName: "Hani-Fayed-CV.pdf", mimeType: "application/pdf" },
  robotImages: [
    {
      fileName: "robot-studio.jpg",
      mimeType: "image/jpeg",
      alt: "The W.E R.E.S.C.U.E robot: a tracked chassis with cameras, sensors and a round scanner mounted on top",
    },
    {
      fileName: "robot-outdoor.jpg",
      mimeType: "image/jpeg",
      alt: "The W.E R.E.S.C.U.E robot on paving stones outdoors",
    },
  ],
} as const;
