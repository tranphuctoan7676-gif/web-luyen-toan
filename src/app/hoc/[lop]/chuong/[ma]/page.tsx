import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TimedTest } from "@/components/quiz/TimedTest";
import { findChapter } from "@/lib/curriculum";
import { fetchQuestions } from "@/lib/quiz-server";

const MINUTES = 15;
const COUNT = 10;

export default function ChapterTestPage({ params }: PageProps<"/hoc/[lop]/chuong/[ma]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Đang tải đề...</p>}>
      <ChapterTest params={params} />
    </Suspense>
  );
}

async function ChapterTest({ params }: { params: PageProps<"/hoc/[lop]/chuong/[ma]">["params"] }) {
  const { lop, ma } = await params;
  const grade = Number(lop);
  const chapter = findChapter(grade, ma);
  if (!chapter) notFound();
  const questions = await fetchQuestions(chapter.lessons.map((l) => l.id), COUNT);

  return (
    <div className="space-y-4">
      <Link href={`/hoc/${grade}`} className="text-sm text-indigo-700">← Toán {grade}</Link>
      <h1 className="text-2xl font-bold">Kiểm tra {MINUTES} phút · Chương {chapter.code}. {chapter.title}</h1>
      {questions.length < 5 ? (
        <p className="rounded border bg-white p-4 text-slate-600">Chương này chưa đủ câu hỏi để ra đề, em quay lại sau nhé.</p>
      ) : (
        <TimedTest questions={questions} scope={chapter.id} minutes={MINUTES} />
      )}
    </div>
  );
}
