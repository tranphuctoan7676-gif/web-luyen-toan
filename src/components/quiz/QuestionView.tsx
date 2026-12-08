"use client";

import { MathText } from "@/components/MathText";
import type { AnswerValue, QuizQuestion } from "@/lib/quiz";

type Props = {
  q: QuizQuestion;
  index: number;
  value: AnswerValue;
  onChange: (v: AnswerValue) => void;
  locked?: boolean;
  correct?: number | boolean[] | string;
};

const LETTERS = ["A", "B", "C", "D"];

export function QuestionView({ q, index, value, onChange, locked, correct }: Props) {
  return (
    <div className="space-y-3">
      <p className="font-semibold">Câu {index + 1}.</p>
      <MathText text={q.content} className="block" />

      {q.type === "mcq" && q.options && (
        <div className="grid gap-2">
          {q.options.map((o, i) => {
            const chosen = value === i;
            const isRight = locked && correct === i;
            const isWrong = locked && chosen && correct !== i;
            return (
              <button
                key={i}
                type="button"
                disabled={locked}
                onClick={() => onChange(i)}
                className={`rounded border px-3 py-2 text-left ${chosen ? "border-indigo-600 bg-indigo-50" : "bg-white"} ${isRight ? "border-green-600 bg-green-50" : ""} ${isWrong ? "border-red-600 bg-red-50" : ""}`}
              >
                <b>{LETTERS[i]}.</b> <MathText text={o} />
              </button>
            );
          })}
        </div>
      )}

      {q.type === "true_false" && q.options && Array.isArray(value) && (
        <div className="space-y-2">
          {q.options.map((o, i) => {
            const right = locked && Array.isArray(correct) ? correct[i] : undefined;
            return (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded border bg-white px-3 py-2">
                <span className="flex-1">
                  <b>{"abcd"[i]})</b> <MathText text={o} />
                </span>
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      const next = [...value];
                      next[i] = v;
                      onChange(next);
                    }}
                    className={`rounded border px-3 py-1 text-sm ${value[i] === v ? "border-indigo-600 bg-indigo-600 text-white" : ""} ${locked && right === v ? "ring-2 ring-green-600" : ""}`}
                  >
                    {v ? "Đúng" : "Sai"}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {q.type === "short" && (
        <div className="flex items-center gap-2">
          <input
            inputMode="decimal"
            disabled={locked}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Nhập đáp số, ví dụ 12 hoặc -2,5"
            className="w-56 rounded border px-3 py-2"
          />
          {locked && typeof correct === "string" && (
            <span>Đáp số đúng: <b className="text-green-700">{correct.replace(".", ",")}</b></span>
          )}
        </div>
      )}
    </div>
  );
}
