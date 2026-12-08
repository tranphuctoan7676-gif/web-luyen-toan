import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurriculum, STRAND_LABELS, SUPPORTED_GRADES } from "@/lib/curriculum";

export function generateStaticParams() {
  return SUPPORTED_GRADES.map((g) => ({ lop: String(g) }));
}

export default async function GradePage({ params }: PageProps<"/hoc/[lop]">) {
  const { lop } = await params;
  const curriculum = getCurriculum(Number(lop));
  if (!curriculum) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Toán {curriculum.grade}</h1>
        <p className="text-sm text-slate-500">Theo SGK {curriculum.bookName}</p>
      </div>
      {curriculum.chapters.map((chapter) => (
        <section key={chapter.id} className="rounded border bg-white p-4">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">
              Chương {chapter.code}. {chapter.title}
            </h2>
            <span className="shrink-0 text-xs text-slate-500">
              {STRAND_LABELS[chapter.strand]} · Tập {chapter.volume}
            </span>
          </div>
          <ul className="space-y-1 text-sm">
            {chapter.lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link href={`/hoc/${curriculum.grade}/bai/${lesson.number}`} className="flex justify-between gap-2 rounded px-2 py-1 hover:bg-indigo-50">
                  <span>Bài {lesson.number}. {lesson.title}</span>
                  <span className="text-slate-400">tr. {lesson.page}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/hoc/${curriculum.grade}/chuong/${chapter.code.toLowerCase()}`} className="mt-3 inline-block rounded border border-indigo-600 px-3 py-1 text-sm text-indigo-700">
            Kiểm tra 15 phút chương {chapter.code}
          </Link>
        </section>
      ))}
    </div>
  );
}
