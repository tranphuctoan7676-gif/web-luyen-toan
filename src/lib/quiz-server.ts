import { createClient, isSupabaseConfigured } from "./supabase/server";
import type { QuizQuestion } from "./quiz";

/** Lấy ngẫu nhiên câu đã duyệt (không có đáp án) của các bài. */
export async function fetchQuestions(lessonIds: string[], limit: number): Promise<QuizQuestion[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_questions", { p_lesson_ids: lessonIds, p_limit: limit });
  if (error) throw new Error(error.message);
  return (data ?? []) as QuizQuestion[];
}
