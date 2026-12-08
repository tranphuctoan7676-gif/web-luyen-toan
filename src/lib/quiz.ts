export type QuizQuestion = {
  id: string;
  lesson_id: string;
  type: "mcq" | "true_false" | "short";
  level: string;
  content: string;
  options: string[] | null;
};

export type AnswerValue = number | (boolean | null)[] | string | null;

export type QuestionResult = {
  question_id: string;
  answer: AnswerValue;
  points: number;
  correct_answer: number | boolean[] | string;
  solution: string;
};

export type AttemptResult = {
  attempt_id: string | null;
  score: number;
  total: number;
  results: QuestionResult[];
};

export function emptyAnswer(q: QuizQuestion): AnswerValue {
  return q.type === "true_false" ? [null, null, null, null] : q.type === "short" ? "" : null;
}

export function isAnswered(q: QuizQuestion, a: AnswerValue) {
  if (q.type === "mcq") return typeof a === "number";
  if (q.type === "short") return typeof a === "string" && a.trim() !== "";
  return Array.isArray(a) && a.every((x) => x !== null);
}

/** Hiển thị điểm kiểu Việt Nam: 2,75 */
export function formatScore(n: number) {
  return Number(n.toFixed(2)).toString().replace(".", ",");
}
