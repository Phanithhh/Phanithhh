// Draws assets/commit-grid.svg from the public GitHub contribution calendar.
import { writeFileSync } from "node:fs";
import { GREEN, drawText, textWidth, frame } from "./pixel.mjs";

const user = process.argv[2] ?? "Phanithhh";
const res = await fetch(`https://github.com/users/${user}/contributions`);
if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
const html = await res.text();

const days = [...html.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([tag]) => ({
  week: Number(tag.match(/data-ix="(\d+)"/)[1]),
  date: tag.match(/data-date="([\d-]+)"/)[1],
  level: Number(tag.match(/data-level="(\d)"/)[1]),
}));
// Stop rather than overwrite a good image if GitHub changes its page.
if (days.length < 350) throw new Error(`Only found ${days.length} days`);
const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1].replace(",", "");
if (!total) throw new Error("Total not found");

const W = 840, STEP = 15, SIZE = 12, TOP = 76;
const weeks = Math.max(...days.map((d) => d.week)) + 1;
const left = Math.round((W - weeks * STEP + 3) / 2);
const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");

let body = drawText("> COMMIT GRID", left, 20, 3, GREEN[4]);
const label = `${total} IN LAST 12 MONTHS`;
body += drawText(label, W - left - textWidth(label, 2), 24, 2, GREEN[3]);

let lastMonth = "", lastWeek = -9;
for (const d of days.filter((d) => new Date(d.date).getUTCDay() === 0).sort((a, b) => a.week - b.week)) {
  const month = d.date.slice(5, 7);
  if (month !== lastMonth && d.week - lastWeek >= 3 && d.week < weeks - 2) {
    body += drawText(MONTHS[month - 1], left + d.week * STEP, 58, 1.5, GREEN[3]);
    lastWeek = d.week;
  }
  lastMonth = month;
}
for (const d of days) {
  const x = left + d.week * STEP, y = TOP + new Date(d.date).getUTCDay() * STEP;
  const wave = d.level ? ` class="c" style="animation-delay:${(d.week * 0.06).toFixed(2)}s"` : "";
  body += `<rect x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" fill="${GREEN[d.level]}"${wave}/>`;
}
const css = "@keyframes p{0%,12%,to{opacity:1}6%{opacity:.25}}.c{animation:p 6s infinite}@media(prefers-reduced-motion:reduce){.c{animation:none}}";
writeFileSync(new URL("../assets/commit-grid.svg", import.meta.url),
  frame(W, TOP + 7 * STEP + 17, `${total} contributions in the last year`, body, css));
console.log(`${days.length} days, ${total} contributions`);
