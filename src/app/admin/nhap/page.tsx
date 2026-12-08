import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin";
import { ImportForm } from "./ImportForm";

export default function ImportPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải...</p>}>
      <Guarded />
    </Suspense>
  );
}

async function Guarded() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-indigo-700">← Ngân hàng câu hỏi</Link>
      <h1 className="text-2xl font-bold">Nhập câu hỏi từ JSON</h1>
      <p className="text-sm text-slate-600">
        Dán mảng câu hỏi theo định dạng trong docs/question-format.md. Hệ thống kiểm tra mã bài có
        trong mục lục SGK, đúng dạng đáp án, công thức LaTeX hợp lệ. Chỉ cần 1 câu lỗi là không nhập
        câu nào. Câu nhập vào luôn ở trạng thái chờ duyệt.
      </p>
      <ImportForm />
    </div>
  );
}
