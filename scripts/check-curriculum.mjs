// Kiểm tra file khung chương trình: id không trùng, số bài liên tục, đủ trường.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = "content/curriculum";
let errors = 0;
const fail = (msg) => { console.error("LỖI:", msg); errors++; };
const STRANDS = new Set(["so-dai-so", "hinh-hoc-do-luong", "thong-ke-xac-suat"]);

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const ids = new Set();
  let expected = 1;
  for (const ch of data.chapters) {
    if (!STRANDS.has(ch.strand)) fail(`${file} ${ch.id}: mạch nội dung lạ "${ch.strand}"`);
    if (ids.has(ch.id)) fail(`${file}: trùng id ${ch.id}`);
    ids.add(ch.id);
    for (const l of ch.lessons) {
      if (ids.has(l.id)) fail(`${file}: trùng id ${l.id}`);
      ids.add(l.id);
      if (l.number !== expected) fail(`${file}: Bài ${l.number} lẽ ra là Bài ${expected}`);
      if (!l.title || !Number.isInteger(l.page)) fail(`${file} ${l.id}: thiếu tên bài hoặc trang`);
      expected = l.number + 1;
    }
  }
  console.log(`${file}: ${data.chapters.length} chương, ${expected - 1} bài`);
}
process.exit(errors ? 1 : 0);
