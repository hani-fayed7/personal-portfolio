import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The picture shown when a page is shared (Open Graph and X cards), in the site's blueprint
// style. Space Mono is read from src/assets/fonts (OFL, see THIRD_PARTY_NOTICES.md); the
// files are added to the server bundle in next.config.ts, because cards are drawn again on
// the server after a publish.

export const shareCardSize = { width: 1200, height: 630 };

const ink = "#0a1220";
const muted = "#566174";
const accent = "#0068c9";
const grid = "#eaeef4";

const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));

/** Cuts long text at the last whole word that fits, and adds an ellipsis. */
function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length).replace(/[,;:]$/, "")}…`;
}

export async function shareCard({ title, line, footer }: { title: string; line?: string; footer: string }) {
  const [bold, regular] = await Promise.all([font("SpaceMono-Bold.ttf"), font("SpaceMono-Regular.ttf")]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: "#ffffff",
          backgroundImage: `linear-gradient(${grid} 1px, transparent 1px), linear-gradient(90deg, ${grid} 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
          borderLeft: `16px solid ${accent}`,
          fontFamily: "Space Mono",
          color: ink,
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: accent }}>hanifayed.me</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: title.length > 28 ? 64 : 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            {shorten(title, 60)}
          </div>
          {line ? <div style={{ display: "flex", fontSize: 30, color: muted, lineHeight: 1.35 }}>{shorten(line, 140)}</div> : null}
        </div>
        <div style={{ display: "flex", fontSize: 26, color: ink }}>{footer}</div>
      </div>
    ),
    {
      ...shareCardSize,
      fonts: [
        { name: "Space Mono", data: bold, weight: 700, style: "normal" },
        { name: "Space Mono", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}
