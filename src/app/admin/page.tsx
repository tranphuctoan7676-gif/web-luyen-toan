import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { getCurriculum, SUPPORTED_GRADES } from "@/lib/curriculum";
import { LEVEL_LABELS, TYPE_LABELS } from "@/lib/questions";
import { MathText } from "@/components/MathText";
import { setQuestionStatus } from "./actions";

const STATUS_LABELS: Record<string, string> = {
  draft: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};

type Row = {
  id: string;
  lesson_id: string;
  grade: number;
  type: keyof typeof TYPE_LABELS;
  level: keyof typeof LEVEL_LABELS;
  content: string;
  options: string[] | null;
  answer: number | boolean[] | string;
  solution: string;
  checks: Record<string, string>;
  status: string;
  review_note: string | null;
};

function lessonTitle(grade: number, lessonId: string) {
  for (const c of getCurriculum(grade)?.chapters ?? []) {
    const l = c.lessons.find((x) => x.id === lessonId);
    if (l) return `Toán ${grade} · Bài ${l.number}. ${l.title}`;
  }
  return lessonId;
}

function AnswerView({ q }: { q: Row }) {
  if (q.type === "mcq" && q.options) {
    return (
      <ol className="list-[upper-alpha] space-y-1 pl-6">
        {q.options.map((o, i) => (
          <li key={i} className={i === q.answer ? "font-semibold text-green-700" : ""}>
            <MathText text={o} /> {i === q.answer && "✓"}
          </li>
        ))}
      </ol>
    );
  }
  if (q.type === "true_false" && q.options && Array.isArray(q.answer)) {
    const ans = q.answer;
    return (
      <ol className="list-[lower-alpha] space-y-1 pl-6">
        {q.options.map((o, i) => (
          <li key={i}>
            <MathText text={o} />{" "}
            <b className={ans[i] ? "text-green-700" : "text-red-700"}>{ans[i] ? "Đúng" : "Sai"}</b>
          </li>
        ))}
      </ol>
    );
  }
  return <p>Đáp số: <b className="text-green-700">{String(q.answer).replace(".", ",")}</b></p>;
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải...</p>}>
      <QuestionBank searchParams={searchParams} />
    </Suspense>
  );
}

async function QuestionBank({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.trang_thai === "string" ? sp.trang_thai : "draft";
  const grade = Number(sp.lop) || undefined;

  let query = supabase.from("questions").select("*").order("lesson_id").order("id").limit(100);
  if (status !== "all") query = query.eq("status", status);
  if (grade) query = query.eq("grade", grade);
  const { data, error } = await query;
  const rows = (data ?? []) as Row[];

  const link = (s: string, g?: number) => `/admin?trang_thai=${s}${g ? `&lop=${g}` : ""}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ngân hàng câu hỏi</h1>
        <Link href="/admin/nhap" className="rounded bg-indigo-600 px-3 py-2 text-sm text-white">Nhập câu hỏi</Link>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {["draft", "approved", "rejected", "all"].map((s) => (
          <Link key={s} href={link(s, grade)} className={`rounded border px-3 py-1 ${s === status ? "bg-slate-800 text-white" : "bg-white"}`}>
            {STATUS_LABELS[s] ?? "Tất cả"}
          </Link>
        ))}
        <span className="mx-2 text-slate-300">|</span>
        {[undefined, ...SUPPORTED_GRADES].map((g) => (
          <Link key={g ?? 0} href={link(status, g)} className={`rounded border px-3 py-1 ${g === grade ? "bg-slate-800 text-white" : "bg-white"}`}>
            {g ? `Lớp ${g}` : "Mọi lớp"}
          </Link>
        ))}
      </div>

      {error && <p className="text-red-700">Lỗi đọc dữ liệu: {error.message}</p>}
      {!error && rows.length === 0 && <p className="text-slate-500">Không có câu nào.</p>}

      {rows.map((q) => {
        const canApprove = ["pass", "not_applicable"].includes(q.checks?.sympy) && q.checks?.ai_review === "pass";
        return (
          <article key={q.id} className="space-y-3 rounded border bg-white p-4">
            <div className="flex flex-wrap gap-x-3 text-xs text-slate-500">
              <span className="font-mono">{q.id}</span>
              <span>{lessonTitle(q.grade, q.lesson_id)}</span>
              <span>{TYPE_LABELS[q.type]}</span>
              <span>{LEVEL_LABELS[q.level]}</span>
              <span>{STATUS_LABELS[q.status]}</span>
            </div>
            <MathText text={q.content} className="block" />
            <AnswerView q={q} />
            <details className="text-sm">
              <summary className="cursor-pointer text-indigo-700">Lời giải</summary>
              <MathText text={q.solution} className="mt-2 block whitespace-pre-line" />
            </details>
            <p className="text-xs">
              SymPy: <b>{q.checks?.sympy ?? "chưa chạy"}</b> · AI soát lại: <b>{q.checks?.ai_review ?? "chưa có"}</b>
              {q.review_note && <> · Ghi chú: {q.review_note}</>}
            </p>
            <form action={setQuestionStatus} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={q.id} />
              <input name="note" placeholder="Ghi chú (tuỳ chọn)" className="min-w-40 flex-1 rounded border px-2 py-1 text-sm" />
              <button name="status" value="approved" disabled={!canApprove || q.status === "approved"}
                className="rounded bg-green-600 px-3 py-1 text-sm text-white disabled:opacity-40">Duyệt</button>
              <button name="status" value="rejected" disabled={q.status === "rejected"}
                className="rounded bg-red-600 px-3 py-1 text-sm text-white disabled:opacity-40">Từ chối</button>
              {q.status !== "draft" && (
                <button name="status" value="draft" className="rounded border px-3 py-1 text-sm">Về chờ duyệt</button>
              )}
            </form>
          </article>
        );
      })}
    </div>
  );
}
