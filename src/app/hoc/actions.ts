"use server";

import { createClient } from "@/lib/supabase/server";
import type { AnswerValue, AttemptResult } from "@/lib/quiz";

export async function checkAnswer(questionId: string, answer: AnswerValue) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_answer", {
    p_question_id: questionId,
    p_answer: answer,
  });
  if (error) throw new Error("Không chấm được câu này, thử lại sau.");
  return data as { points: number; correct_answer: number | boolean[] | string; solution: string };
}

export async function submitAttempt(
  mode: "practice" | "test",
  scope: string,
  answers: { question_id: string; answer: AnswerValue }[],
  startedAt: string,
) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_attempt", {
    p_mode: mode,
    p_scope: scope,
    p_answers: answers,
    p_started_at: startedAt,
  });
  if (error) throw new Error("Không nộp được bài, thử lại sau.");
  return data as AttemptResult;
}
