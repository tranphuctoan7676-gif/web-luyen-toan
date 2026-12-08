import katex from "katex";
import { getCurriculum } from "./curriculum";

export const QUESTION_TYPES = ["mcq", "true_false", "short"] as const;
export const QUESTION_LEVELS = ["nhan_biet", "thong_hieu", "van_dung", "van_dung_cao"] as const;

export const LEVEL_LABELS: Record<(typeof QUESTION_LEVELS)[number], string> = {
  nhan_biet: "Nhận biết",
  thong_hieu: "Thông hiểu",
  van_dung: "Vận dụng",
  van_dung_cao: "Vận dụng cao",
};

export const TYPE_LABELS: Record<(typeof QUESTION_TYPES)[number], string> = {
  mcq: "Trắc nghiệm 4 lựa chọn",
  true_false: "Đúng/Sai",
  short: "Trả lời ngắn",
};

export type QuestionInput = {
  id: string;
  lesson_id: string;
  grade: number;
  type: (typeof QUESTION_TYPES)[number];
  level: (typeof QUESTION_LEVELS)[number];
  content: string;
  options: string[] | null;
  answer: number | boolean[] | string;
  solution: string;
  verify: Record<string, unknown> | null;
  checks: Record<string, unknown>;
  source: string;
};

export type ValidationResult = {
  valid: QuestionInput[];
  errors: string[];
  warnings: string[];
};

const SHORT_ANSWER = /^-?\d+([.,]\d+)?$/;

/** Kiểm tra mọi đoạn $...$ hợp lệ: số dấu $ chẵn và KaTeX dịch được. */
export function latexErrors(text: string): string[] {
  const errs: string[] = [];
  const dollars = (text.match(/(?<!\\)\$/g) ?? []).length;
  if (dollars % 2 !== 0) errs.push("số dấu $ bị lẻ");
  for (const m of text.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)) {
    const tex = m[1] ?? m[2];
    try {
      katex.renderToString(tex, { throwOnError: true, displayMode: Boolean(m[1]) });
    } catch (e) {
      errs.push(`công thức lỗi "${tex}": ${(e as Error).message.split("\n")[0]}`);
    }
  }
  return errs;
}

function lessonExists(grade: number, lessonId: string) {
  return Boolean(
    getCurriculum(grade)?.chapters.some((c) => c.lessons.some((l) => l.id === lessonId)),
  );
}

export function validateQuestions(raw: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const valid: QuestionInput[] = [];

  if (!Array.isArray(raw)) {
    return { valid, errors: ["Dữ liệu phải là một mảng JSON [ {...}, {...} ]"], warnings };
  }

  const seen = new Set<string>();
  raw.forEach((item, index) => {
    const q = (item ?? {}) as Record<string, unknown>;
    const label = `Câu ${index + 1}${typeof q.id === "string" ? ` (${q.id})` : ""}`;
    const errs: string[] = [];

    const id = typeof q.id === "string" ? q.id.trim() : "";
    if (!id) errs.push("thiếu id");
    else if (seen.has(id)) errs.push("trùng id trong cùng lần nhập");
    seen.add(id);

    const grade = Number(q.grade);
    const lessonId = typeof q.lesson_id === "string" ? q.lesson_id : "";
    if (!getCurriculum(grade)) errs.push(`grade ${String(q.grade)} chưa hỗ trợ`);
    else if (!lessonExists(grade, lessonId))
      errs.push(`lesson_id "${lessonId}" không có trong mục lục Toán ${grade}`);

    const type = q.type as QuestionInput["type"];
    if (!QUESTION_TYPES.includes(type)) errs.push(`type phải là ${QUESTION_TYPES.join(", ")}`);
    const level = q.level as QuestionInput["level"];
    if (!QUESTION_LEVELS.includes(level)) errs.push(`level phải là ${QUESTION_LEVELS.join(", ")}`);

    const content = typeof q.content === "string" ? q.content.trim() : "";
    const solution = typeof q.solution === "string" ? q.solution.trim() : "";
    if (!content) errs.push("thiếu content");
    if (!solution) errs.push("thiếu solution (lời giải)");

    let options: string[] | null = null;
    let answer: QuestionInput["answer"] = "";

    if (type === "mcq" || type === "true_false") {
      const opts = q.options;
      if (!Array.isArray(opts) || opts.length !== 4 || opts.some((o) => typeof o !== "string" || !o.trim())) {
        errs.push("options phải có đúng 4 chuỗi không rỗng");
      } else {
        options = opts.map((o: string) => o.trim());
        if (new Set(options).size !== 4) errs.push("options có 2 lựa chọn trùng nhau");
      }
    }
    if (type === "mcq") {
      if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) > 3)
        errs.push("answer của mcq phải là số 0, 1, 2 hoặc 3 (vị trí đáp án đúng)");
      else answer = q.answer as number;
    }
    if (type === "true_false") {
      if (!Array.isArray(q.answer) || q.answer.length !== 4 || q.answer.some((a) => typeof a !== "boolean"))
        errs.push("answer của true_false phải là mảng 4 giá trị true/false");
      else answer = q.answer as boolean[];
    }
    if (type === "short") {
      if (q.options != null) errs.push("câu trả lời ngắn không có options");
      const a = String(q.answer ?? "").trim();
      if (!SHORT_ANSWER.test(a)) errs.push('answer của câu trả lời ngắn phải là một số, ví dụ "12" hoặc "-2,5"');
      else answer = a.replace(",", ".");
    }

    for (const [field, text] of [["content", content], ["solution", solution], ...(options ?? []).map((o, i) => [`options[${i}]`, o])]) {
      for (const e of latexErrors(text)) errs.push(`${field}: ${e}`);
    }

    const checks = (q.checks && typeof q.checks === "object" ? q.checks : {}) as Record<string, unknown>;
    if (!["pass", "not_applicable"].includes(String(checks.sympy)))
      warnings.push(`${label}: chưa có kết quả SymPy pass, sẽ không duyệt được`);
    if (checks.ai_review !== "pass")
      warnings.push(`${label}: chưa có kết quả AI soát lại, sẽ không duyệt được`);

    if (errs.length) {
      errors.push(`${label}: ${errs.join("; ")}`);
      return;
    }
    valid.push({
      id,
      lesson_id: lessonId,
      grade,
      type,
      level,
      content,
      options,
      answer,
      solution,
      verify: (q.verify as Record<string, unknown>) ?? null,
      checks,
      source: typeof q.source === "string" ? q.source : "ai",
    });
  });

  return { valid, errors, warnings };
}
