"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { validateQuestions } from "@/lib/questions";

export type ImportState = {
  ok: boolean;
  message: string;
  errors: string[];
  warnings: string[];
};

export async function importQuestions(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const { supabase } = await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("json") ?? ""));
  } catch (e) {
    return { ok: false, message: "JSON không hợp lệ: " + (e as Error).message, errors: [], warnings: [] };
  }

  const { valid, errors, warnings } = validateQuestions(raw);
  if (errors.length) {
    return { ok: false, message: `Có ${errors.length} câu lỗi. Chưa nhập câu nào.`, errors, warnings };
  }

  // Câu mới luôn vào trạng thái draft (database cũng ép như vậy).
  const { error } = await supabase.from("questions").insert(valid);
  if (error) {
    const dup = error.code === "23505" ? " (có id đã tồn tại trong ngân hàng)" : "";
    return { ok: false, message: `Lỗi lưu database${dup}: ${error.message}`, errors: [], warnings };
  }
  revalidatePath("/admin");
  return { ok: true, message: `Đã nhập ${valid.length} câu ở trạng thái chờ duyệt.`, errors: [], warnings };
}

export async function setQuestionStatus(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["approved", "rejected", "draft"].includes(status)) return;
  const note = String(formData.get("note") ?? "").trim() || null;
  const { error } = await supabase
    .from("questions")
    .update({ status, review_note: note })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}
