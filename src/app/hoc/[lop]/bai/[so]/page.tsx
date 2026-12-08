import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Practice } from "@/components/quiz/Practice";
import { findLesson } from "@/lib/curriculum";
import { fetchQuestions } from "@/lib/quiz-server";

export default function LessonPage({ params }: PageProps<"/hoc/[lop]/bai/[so]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải câu hỏi...</p>}>
      <Lesson params={params} />
    </Suspense>
  );
}

async function Lesson({ params }: { params: PageProps<"/hoc/[lop]/bai/[so]">["params"] }) {
  const { lop, so } = await params;
  const grade = Number(lop);
  const found = findLesson(grade, Number(so));
  if (!found) notFound();
  const { chapter, lesson } = found;
  const questions = await fetchQuestions([lesson.id], 10);

  return (
    <div className="space-y-4">
      <Link href={`/hoc/${grade}`} className="text-sm text-indigo-700">← Toán {grade}</Link>
      <div>
        <p className="text-sm text-slate-500">Chương {chapter.code}. {chapter.title}</p>
        <h1 className="text-2xl font-bold">Bài {lesson.number}. {lesson.title}</h1>
        <p className="text-sm text-slate-500">SGK Toán {grade} tập {chapter.volume}, trang {lesson.page}</p>
      </div>
      {questions.length === 0 ? (
        <p className="rounded border bg-white p-4 text-slate-600">Bài này đang được soạn câu hỏi, em quay lại sau nhé.</p>
      ) : (
        <Practice questions={questions} scope={lesson.id} />
      )}
    </div>
  );
}
