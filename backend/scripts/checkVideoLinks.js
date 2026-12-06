// Tests every YouTube link in content-pack/new/*.txt and tells you which ones are dead.
//   node scripts/checkVideoLinks.js
import fs from "fs";
import path from "path";
const dir = path.resolve("../content-pack/new");
const links = new Set();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".txt")))
  for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/https:\/\/www\.youtube\.com\/watch\?v=[\w-]+/g)) links.add(`${f}  ${m[0]}`);
let dead = 0;
for (const l of links) {
  const [file, url] = l.split("  ");
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
    if (r.ok) console.log("OK   ", file, url, "-", (await r.json()).title.slice(0, 60));
    else { dead++; console.log("DEAD ", file, url, `(status ${r.status})  -> replace this link`); }
  } catch (e) { console.log("?    ", file, url, "could not check:", e.message); }
}
console.log(dead ? `\n${dead} link(s) need replacing.` : "\nAll video links work.");
