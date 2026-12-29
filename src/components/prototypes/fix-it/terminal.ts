// The terminal of the broken site. Its whole transcript is in the page already (FixIt.tsx writes
// every command, what stands above it and what it answers); this script shows it line by line
// as the page gets to it. A command can be typed in two ways: by the scroll, which types it
// letter by letter, or by the visitor's own keys: each right letter moves the page on to where
// that letter is typed, Tab completes the command, and Enter runs it (the page then scrolls
// itself to where the command is done). A press on the terminal does what Enter does.
// The visitor's own scroll always wins: the moment they scroll, the page stops moving by itself.
//
// Nothing here changes the page's text while a command is typed: the line being typed is drawn
// from attributes (the command, how many letters of it are typed, the hint). The magnifier keeps
// a copy of the page, and a change of text makes it copy the whole page again.

export type Point = { x: number; y: number };
/** One stretch of the page that commands belong to: how far it has been scrolled through (eased), and whether it fills the screen now. */
export type TrackState = { p: number; here: boolean; box: DOMRect };
export type Entry = {
  key: string;
  /** Its place among all the commands of the page. */
  index: number;
  track: string;
  /** Where in its track's scroll its typing starts (a), it is entered (b) and it is done (c): each from 0 to 1. */
  a: number;
  b: number;
  c: number;
  cmd: string;
  /** The skill it adds, or the kept skills it uses again. */
  add: string;
  use: string[];
  line: HTMLElement;
  out: HTMLElement | null;
  notes: HTMLElement[];
  /** By the scroll: how far its command is typed, and after that how far it has run. Each from 0 to 1. */
  type: number;
  go: number;
};
export type TerminalFrame = {
  step: number;
  /** Shown at all (the broken site, past the opening, not yet working). */
  on: boolean;
  /** Where it stands: along the bottom of the screen, or under the bar at the top. x and y are where its top left corner goes. */
  at: "bottom" | "top";
  x: number;
  y: number;
  /** A narrow screen: the styles place it, not this script. */
  narrow: boolean;
  /** What a command answers, where that is not fixed text (the checks of the regression). */
  answers: Record<string, string>;
};

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** A letter of the terminal's font is this wide, as a share of the font's size. */
const LETTER = 0.61;

export function makeTerminal(root: HTMLElement) {
  const fine = window.matchMedia("(pointer: fine)").matches;
  let host: HTMLElement | null = null;
  let row: HTMLElement | null = null;
  let cmdBox: HTMLElement | null = null;
  let hintBox: HTMLElement | null = null;
  let tally: HTMLElement | null = null;
  let kept = new Map<string, HTMLElement>();
  let entries: Entry[] = [];
  const byKey = new Map<string, Entry>();
  let tracks: Record<string, TrackState | undefined> = {};
  /** The first command that has not run to its end, and what the line being typed is doing. */
  let current: Entry | null = null;
  let state: "off" | "type" | "run" | "wait" = "off";
  let shown = false;
  /** What the visitor has typed with their own keys: of which command, and how many letters. */
  const keyed = { key: "", n: 0 };
  /** The page moving by itself after a key: from where to where, since when, for how long; set is where it last put the scroll. */
  const drive = { on: false, from: 0, to: 0, began: 0, lasts: 0, set: 0 };
  const place = { y: Number.NaN };
  // What was last written to each element, so that the page is only touched when something changes.
  const styles = new WeakMap<Element, Record<string, string>>();
  const marks = new WeakMap<Element, Record<string, string>>();
  const put = (element: HTMLElement, key: string, value: string) => {
    let memo = styles.get(element);
    if (!memo) styles.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.style.setProperty(key, value);
  };
  const mark = (element: HTMLElement, key: string, value: string) => {
    let memo = marks.get(element);
    if (!memo) marks.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.dataset[key] = value;
  };
  const write = (element: HTMLElement | null, text: string) => {
    if (element && element.textContent !== text) element.textContent = text;
  };
  const seconds = () => performance.now() / 1000;

  /** Where the page's scroll stands when a track has been scrolled through by this share. */
  const scrollAt = (entry: Entry, share: number) => {
    const track = tracks[entry.track];
    if (!track) return null;
    return window.scrollY + track.box.top + share * Math.max(1, track.box.height - window.innerHeight);
  };
  /** Moves the page there by itself: quickly for one letter, at a walking pace for a whole command. */
  const move = (to: number | null, quick: boolean) => {
    if (to === null) return;
    const from = window.scrollY;
    const far = Math.abs(to - from);
    if (far < 1) return;
    Object.assign(drive, { on: true, from, to, began: seconds(), lasts: quick ? 0.14 : clamp(far / 820, 0.55, 1.5), set: from });
  };
  /** How many letters of a command show as typed: by the scroll, or by the visitor's keys, whichever is further. */
  const lettersOf = (entry: Entry) => Math.max(Math.round(entry.type * entry.cmd.length), keyed.key === entry.key ? keyed.n : 0);
  /** Enter, or a press on the terminal: runs the command that is waiting; with none waiting here, goes on to the next one. */
  const enter = () => {
    if (!shown || !current || current.go > 0) return false;
    if (state === "type") {
      Object.assign(keyed, { key: current.key, n: current.cmd.length });
      const end = scrollAt(current, current.c);
      move(end === null ? null : end + 2, false);
    } else {
      // Its part of the page is further down: on to where its command starts.
      const start = scrollAt(current, Math.max(0, current.a - 0.0005));
      if (start === null) return false;
      move(start + 1, false);
    }
    return true;
  };

  const onKey = (event: KeyboardEvent) => {
    if (!shown || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (focus?.closest("input, textarea, select, [contenteditable]")) return;
    if (event.key === "Enter") {
      // Something that can be pressed has the focus: Enter presses that.
      if (focus?.closest("a, button, summary")) return;
      if (enter()) event.preventDefault();
      return;
    }
    const entry = current;
    if (!entry || state !== "type") return;
    const length = entry.cmd.length;
    const n = lettersOf(entry);
    const mine = keyed.key === entry.key && keyed.n > 0;
    if (event.key === "Tab") {
      // Tab moves the focus, as everywhere, unless the visitor is in the middle of typing this command.
      if (!mine || n >= length) return;
      Object.assign(keyed, { key: entry.key, n: length });
      move(scrollAt(entry, entry.b), true);
      event.preventDefault();
      return;
    }
    if (event.key.length !== 1 || n >= length) return;
    const want = entry.cmd[n];
    if (event.key.toLowerCase() !== want.toLowerCase()) return;
    // A space scrolls the page, as everywhere, unless the visitor is in the middle of typing this command.
    if (want === " " && !mine) return;
    Object.assign(keyed, { key: entry.key, n: n + 1 });
    move(scrollAt(entry, entry.a + ((entry.b - entry.a) * (n + 1)) / length), true);
    event.preventDefault();
  };
  /** The visitor scrolls: the page stops moving by itself, and what they typed is what the scroll says. */
  const onScrollByHand = () => {
    drive.on = false;
    keyed.n = 0;
  };
  const onClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("[data-term]")) enter();
  };
  window.addEventListener("keydown", onKey);
  window.addEventListener("wheel", onScrollByHand, { passive: true });
  window.addEventListener("touchmove", onScrollByHand, { passive: true });
  root.addEventListener("click", onClick);

  return {
    /** Finds the terminal again: React swaps it when the way in changes. */
    collect() {
      host = root.querySelector<HTMLElement>("[data-term]");
      row = host?.querySelector<HTMLElement>(".fx-term-now") ?? null;
      cmdBox = host?.querySelector<HTMLElement>("[data-cmd-line]") ?? null;
      hintBox = host?.querySelector<HTMLElement>("[data-hint]") ?? null;
      tally = host?.querySelector<HTMLElement>("[data-tally]") ?? null;
      kept = new Map([...(host?.querySelectorAll<HTMLElement>("[data-kept]") ?? [])].map((element) => [element.dataset.kept ?? "", element]));
      const lines = [...(host?.querySelectorAll<HTMLElement>(".fx-ln") ?? [])];
      entries = lines
        .filter((line) => line.dataset.kind === "cmd")
        .map((line, index) => {
          const key = line.dataset.entry ?? "";
          return {
            key,
            index,
            track: line.dataset.track ?? "",
            a: Number(line.dataset.a) || 0,
            b: Number(line.dataset.b) || 0,
            c: Number(line.dataset.c) || 0,
            cmd: line.textContent ?? "",
            add: line.dataset.add ?? "",
            use: (line.dataset.use ?? "").split("|").filter(Boolean),
            line,
            out: lines.find((item) => item.dataset.kind === "out" && item.dataset.for === key) ?? null,
            notes: lines.filter((item) => item.dataset.kind === "note" && item.dataset.for === key),
            type: 0,
            go: 0,
          };
        });
      byKey.clear();
      for (const entry of entries) byKey.set(entry.key, entry);
      current = null;
      state = "off";
      drive.on = false;
      keyed.n = 0;
      place.y = Number.NaN;
    },
    /** First in a frame: how far each command has got, from how far its track has been scrolled. */
    read(next: Record<string, TrackState | undefined>) {
      tracks = next;
      current = null;
      for (const entry of entries) {
        const p = tracks[entry.track]?.p ?? 0;
        entry.type = clamp((p - entry.a) / Math.max(0.00001, entry.b - entry.a));
        entry.go = clamp((p - entry.b) / Math.max(0.00001, entry.c - entry.b));
        if (!current && entry.go < 1) current = entry;
      }
      const here = !!current && !!tracks[current.track]?.here;
      state = !host ? "off" : !current || !here ? "wait" : current.go > 0 ? "run" : "type";
      // The page moving by itself, after a key. If the scroll is not where this script last put it, the visitor has scrolled: theirs wins.
      if (drive.on) {
        if (Math.abs(window.scrollY - drive.set) > 3) drive.on = false;
        else {
          const t = clamp((seconds() - drive.began) / drive.lasts);
          window.scrollTo({ top: mix(drive.from, drive.to, t * t * (3 - 2 * t)), behavior: "instant" });
          drive.set = window.scrollY;
          if (t >= 1) drive.on = false;
        }
      }
    },
    /** Last in a frame: shows the lines the page has got to, the line being typed, the kept signs, and puts the terminal in its place. */
    draw(frame: TerminalFrame) {
      shown = frame.on && !!host;
      if (!host) return;
      const at = current ? current.index : entries.length;
      let added = 0;
      const using = current && current.go > 0 && current.go < 1 ? current.use : [];
      const done = new Set<string>();
      for (const entry of entries) {
        const past = entry.index < at;
        const mine = entry === current;
        const here = !!tracks[entry.track]?.here;
        mark(entry.line, "on", past || (mine && entry.go > 0) ? "1" : "0");
        if (entry.out) {
          mark(entry.out, "on", past ? "1" : "0");
          const answer = frame.answers[entry.key];
          if (answer) write(entry.out, answer);
        }
        for (const note of entry.notes) mark(note, "on", past || (mine && (here || entry.type > 0)) ? "1" : "0");
        if (past && entry.add) {
          added += 1;
          done.add(entry.add);
        }
      }
      write(tally, String(added));
      for (const [name, element] of kept) {
        mark(element, "on", done.has(name) ? "1" : "0");
        mark(element, "use", using.includes(name) ? "1" : "0");
      }
      // The line being typed: the whole command is there as a hint of what to type, and so many letters of it are typed.
      let cmd = "";
      let n = 0;
      let hint = "";
      if (state === "type" && current) {
        cmd = current.cmd;
        n = lettersOf(current);
        const byKeys = keyed.key === current.key && keyed.n > 0;
        if (n >= cmd.length) hint = fine ? "press Enter" : "tap to run it";
        else if (byKeys) hint = "Tab completes it, Enter runs it";
        else hint = fine ? "type it, or keep scrolling" : "tap to run, or scroll";
      } else if (state === "run") hint = "working…";
      else if (state === "wait" && current) hint = fine ? "keep scrolling, or press Enter" : "keep scrolling";
      if (cmdBox) {
        mark(cmdBox, "cmd", cmd);
        put(cmdBox, "--n", String(n));
      }
      if (hintBox) mark(hintBox, "hint", hint);
      mark(host, "state", state);
      mark(host, "at", frame.at);
      if (frame.narrow) {
        if (!Number.isNaN(place.y)) {
          place.y = Number.NaN;
          styles.delete(host);
          host.style.removeProperty("translate");
        }
        return;
      }
      place.y = Number.isNaN(place.y) || !frame.on || Math.abs(frame.y - place.y) < 0.5 ? frame.y : mix(place.y, frame.y, 1 - Math.exp(-frame.step * 7));
      put(host, "translate", `${frame.x.toFixed(1)}px ${place.y.toFixed(1)}px`);
    },
    entry: (key: string) => byKey.get(key),
    /** The command being typed or run now, if its part of the page fills the screen. */
    active: () => (state === "type" || state === "run" ? current : null),
    /** True while a command is being typed, by the scroll or by the visitor. */
    typing: () => state === "type" && !!current && lettersOf(current) > 0 && lettersOf(current) < current.cmd.length,
    /** How many commands have run so far: the mascot takes a different thing to type on for each. */
    turn: () => (current ? current.index : entries.length),
    /** Where a command's tag leaves from: the middle of its text in the terminal's lines. */
    origin(entry: Entry): Point | null {
      const box = entry.line.getBoundingClientRect();
      if (!box.height) return null;
      const size = parseFloat(getComputedStyle(entry.line).fontSize) || 14;
      return { x: box.left + Math.min(box.width, (entry.cmd.length + 2) * size * LETTER) / 2, y: box.top + box.height / 2 };
    },
    /** The line being typed: the mascot looks there while a command is typed. */
    line(): Point | null {
      const box = row?.getBoundingClientRect();
      return box && box.height ? { x: box.left + Math.min(box.width * 0.5, 180), y: box.top + box.height / 2 } : null;
    },
    /** Where the terminal keeps a skill's sign, if it shows there. */
    kept(skill: string): Point | null {
      const box = kept.get(skill)?.getBoundingClientRect();
      return box && box.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null;
    },
    sign: (skill: string) => kept.get(skill) ?? null,
    box: () => host?.getBoundingClientRect() ?? null,
    dispose() {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onScrollByHand);
      window.removeEventListener("touchmove", onScrollByHand);
      root.removeEventListener("click", onClick);
    },
  };
}
export type Terminal = ReturnType<typeof makeTerminal>;
