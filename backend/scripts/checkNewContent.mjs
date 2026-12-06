import mammoth from "mammoth";
import fs from "fs";
import path from "path";
import { parseDocument } from "../services/documentParser.js";
const dir = path.resolve("../content-pack/new");
let bad = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".docx"))) {
  const text = (await mammoth.extractRawText({ buffer: fs.readFileSync(path.join(dir, f)) })).value.replace(/\n\n/g, "\n");
  const { items, warnings } = parseDocument(text);
  const by = {};
  items.forEach((i) => (by[i.type] = (by[i.type] || 0) + (i.questionBank ? 1 : 1)));
  const q = items.filter((i) => i.questionBank).map((i) => i.questionBank.length).join("/");
  const wrongIdx = items.filter((i) => i.questionBank).some((i) => i.questionBank.some((x) => x.correctAnswerIndex == null || x.options.length !== 4));
  console.log(f.padEnd(40), JSON.stringify(by), "Qs:", q, "warnings:", warnings.length, wrongIdx ? "BAD OPTIONS" : "");
  warnings.slice(0, 5).forEach((w) => console.log("   !", w));
  if (warnings.length || wrongIdx) bad++;
}
console.log(bad ? "PROBLEMS FOUND" : "ALL FILES PARSE CLEANLY");
