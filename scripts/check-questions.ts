// Chạy cùng bộ kiểm tra của trang admin trên các file content/questions/*.json.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { validateQuestions } from "../src/lib/questions";

const dir = "content/questions";
let failed = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const { valid, errors, warnings } = validateQuestions(JSON.parse(readFileSync(join(dir, file), "utf8")));
  console.log(`${file}: ${valid.length} câu hợp lệ, ${errors.length} lỗi, ${warnings.length} cảnh báo`);
  errors.forEach((e) => console.log("  LỖI:", e));
  warnings.forEach((w) => console.log("  Cảnh báo:", w));
  failed += errors.length;
}
process.exit(failed ? 1 : 0);
