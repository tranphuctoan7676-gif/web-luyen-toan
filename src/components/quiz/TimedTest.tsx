"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { MathText } from "@/components/MathText";
import { submitAttempt } from "@/app/hoc/actions";
import { emptyAnswer, formatScore, type AnswerValue, type AttemptResult, type QuizQuestion } from "@/lib/quiz";
import { QuestionView } from "./QuestionView";

export function TimedTest({ questions, scope, minutes }: { questions: QuizQuestion[]; scope: string; minutes: number }) {
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [left, setLeft] = useState(minutes * 60);
  const [answers, setAnswers] = useState<AnswerValue[]>(() => questions.map(emptyAnswer));
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const submitted = useRef(false);

  const submit = useCallback(() => {
    if (submitted.current || !startedAt) return;
    submitted.current = true;
    setError("");
    startTransition(async () => {
      try {
        setResult(
          await submitAttempt(
            "test",
            scope,
            questions.map((q, i) => ({ question_id: q.id, answer: answers[i] })),
            startedAt,
          ),
        );
      } catch (e) {
        submitted.current = false;
        setError((e as Error).message);
      }
    });
  }, [answers, questions, scope, startedAt]);

  useEffect(() => {
    if (!startedAt || result) return;
    const end = new Date(startedAt).getTime() + minutes * 60_000;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) submit();
    }, 1000);
    return () => clearInterval(timer);
  }, [startedAt, result, minutes, submit]);

  if (!startedAt) {
    return (
      <div className="space-y-3 rounded border bg-white p-4 text-center">
        <p>{questions.length} câu · {minutes} phút. Hết giờ bài tự nộp.</p>
        <button onClick={() => setStartedAt(new Date().toISOString())} className="rounded bg-indigo-600 px-4 py-2 text-white">
          Bắt đầu làm bài
        </button>
      </div>
    );
  }

  if (result) {
    const byId = new Map(result.results.map((r) => [r.question_id, r]));
    const score10 = (result.score / result.total) * 10;
    return (
      <div className="space-y-4">
        <div className="rounded border bg-white p-4 text-center">
          <p>Điểm của em (thang 10)</p>
          <p className="text-4xl font-bold text-indigo-700">{formatScore(score10)}</p>
          <p className="text-sm text-slate-500">Đúng {formatScore(result.score)}/{result.total} câu</p>
        </div>
        {questions.map((q, i) => {
          const r = byId.get(q.id);
          return (
            <div key={q.id} className="space-y-3 rounded border bg-white p-4">
              <QuestionView q={q} index={i} value={answers[i]} onChange={() => {}} locked correct={r?.correct_answer} />
              {r && (
                <div className={`rounded p-3 text-sm ${r.points === 1 ? "bg-green-50" : "bg-amber-50"}`}>
                  <p className="font-semibold">{r.points === 1 ? "Đúng" : r.points > 0 ? `Đúng một phần (${formatScore(r.points)})` : "Chưa đúng"}</p>
                  <MathText text={r.solution} className="block whitespace-pre-line" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 flex items-center justify-between rounded border bg-white p-3 shadow-sm">
        <span className={`font-mono text-lg ${left < 60 ? "text-red-600" : ""}`}>{mm}:{ss}</span>
        <button disabled={pending} onClick={submit} className="rounded bg-green-600 px-4 py-2 text-white disabled:opacity-40">
          {pending ? "Đang nộp..." : "Nộp bài"}
        </button>
      </div>
      {error && <p className="text-red-700">{error}</p>}
      {questions.map((q, i) => (
        <div key={q.id} className="rounded border bg-white p-4">
          <QuestionView q={q} index={i} value={answers[i]} onChange={(v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)))} />
        </div>
      ))}
    </div>
  );
}
