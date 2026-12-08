"use client";

import { useState, useTransition } from "react";
import { MathText } from "@/components/MathText";
import { checkAnswer, submitAttempt } from "@/app/hoc/actions";
import { emptyAnswer, formatScore, isAnswered, type AnswerValue, type AttemptResult, type QuizQuestion } from "@/lib/quiz";
import { QuestionView } from "./QuestionView";

type Feedback = { points: number; correct_answer: number | boolean[] | string; solution: string };

export function Practice({ questions, scope }: { questions: QuizQuestion[]; scope: string }) {
  const [startedAt] = useState(() => new Date().toISOString());
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerValue[]>(() => questions.map(emptyAnswer));
  const [feedback, setFeedback] = useState<(Feedback | null)[]>(() => questions.map(() => null));
  const [summary, setSummary] = useState<AttemptResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const q = questions[index];
  const fb = feedback[index];

  function check() {
    setError("");
    startTransition(async () => {
      try {
        const res = await checkAnswer(q.id, answers[index]);
        setFeedback((f) => f.map((x, i) => (i === index ? res : x)));
      } catch (e) {
        setError((e as Error).message);
      }
    });
  }

  function finish() {
    setError("");
    startTransition(async () => {
      try {
        const res = await submitAttempt(
          "practice",
          scope,
          questions.map((qq, i) => ({ question_id: qq.id, answer: answers[i] })),
          startedAt,
        );
        setSummary(res);
      } catch (e) {
        setError((e as Error).message);
      }
    });
  }

  if (summary) {
    return (
      <div className="space-y-3 rounded border bg-white p-4 text-center">
        <p className="text-lg">Em được</p>
        <p className="text-4xl font-bold text-indigo-700">
          {formatScore(summary.score)}/{summary.total}
        </p>
        {!summary.attempt_id && (
          <p className="text-sm text-slate-500">Đăng nhập để lưu kết quả và theo dõi tiến độ.</p>
        )}
        <button onClick={() => window.location.reload()} className="rounded bg-indigo-600 px-4 py-2 text-white">
          Luyện lượt mới
        </button>
      </div>
    );
  }

  const last = index === questions.length - 1;

  return (
    <div className="space-y-4 rounded border bg-white p-4">
      <div className="h-2 rounded bg-slate-100">
        <div className="h-2 rounded bg-indigo-500" style={{ width: `${((index + (fb ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>
      <QuestionView
        q={q}
        index={index}
        value={answers[index]}
        onChange={(v) => setAnswers((a) => a.map((x, i) => (i === index ? v : x)))}
        locked={Boolean(fb)}
        correct={fb?.correct_answer}
      />

      {fb && (
        <div className={`rounded p-3 ${fb.points === 1 ? "bg-green-50" : "bg-amber-50"}`}>
          <p className="font-semibold">
            {fb.points === 1 ? "Chính xác!" : fb.points > 0 ? `Đúng một phần (${formatScore(fb.points)} điểm)` : "Chưa đúng"}
          </p>
          <p className="mt-2 text-sm font-semibold">Lời giải</p>
          <MathText text={fb.solution} className="block whitespace-pre-line text-sm" />
        </div>
      )}

      {error && <p className="text-red-700">{error}</p>}

      <div className="flex justify-end gap-2">
        {!fb && (
          <button disabled={pending || !isAnswered(q, answers[index])} onClick={check}
            className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-40">
            {pending ? "Đang chấm..." : "Kiểm tra"}
          </button>
        )}
        {fb && !last && (
          <button onClick={() => setIndex(index + 1)} className="rounded bg-indigo-600 px-4 py-2 text-white">Câu tiếp</button>
        )}
        {fb && last && (
          <button disabled={pending} onClick={finish} className="rounded bg-green-600 px-4 py-2 text-white disabled:opacity-40">
            {pending ? "Đang lưu..." : "Xem kết quả"}
          </button>
        )}
      </div>
    </div>
  );
}
