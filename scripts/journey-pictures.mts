// Draws the pictures of the still home page (public/journey) from the 3D objects themselves.
// (esbuild comes with tsx.) Run it with `npm run journey:pictures` after changing an object in src/components/journey/models.ts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "ts",
    contents: `
      import { makeJourney } from "@/components/journey/content";
      import { takePictures } from "@/components/journey/pictures";
      import { cvContent as cv } from "@/db/seed/cv-content";
      const rows = (items) => items.map((item) => ({ id: item.id, ...item.data }));
      window.draw = () => takePictures(makeJourney({
        site: { ...cv.site, cvMediaId: null, portraitMediaId: null },
        jobs: rows(cv.experiences), projects: rows(cv.projects), skills: rows(cv.skills),
        certifications: rows(cv.certifications), education: [], languages: [],
      }));`,
  },
  bundle: true,
  write: false,
  format: "iife",
  tsconfig: "tsconfig.json",
});
// Only the colour tokens are needed from the site's styles.
const tokens = readFileSync("src/app/globals.css", "utf8").match(/:root(\[data-theme="dark"\])? \{[^}]*\}/g)!.join("\n");
mkdirSync("public/journey", { recursive: true });
const browser = await chromium.launch();
for (const theme of ["light", "dark"]) {
  const page = await browser.newPage();
  await page.setContent(`<html data-theme="${theme}"><style>${tokens}</style></html>`);
  await page.addScriptTag({ content: outputFiles[0].text });
  const pictures = await page.evaluate(() => (window as unknown as { draw: () => Promise<Record<string, string>> }).draw());
  for (const [kind, data] of Object.entries(pictures)) {
    const file = Buffer.from(data.split(",")[1], "base64");
    writeFileSync(`public/journey/${kind}-${theme}.webp`, file);
    console.log(`${kind}-${theme}.webp`, `${Math.round(file.length / 1024)} KB`);
  }
}
await browser.close();
