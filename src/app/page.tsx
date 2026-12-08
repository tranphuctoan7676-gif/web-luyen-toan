import Link from "next/link";
import { MathText } from "@/components/MathText";

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold">Luyện Toán 7, Toán 8 đúng theo sách giáo khoa</h1>
        <p className="text-slate-600">
          Bài tập theo từng bài của SGK Kết nối tri thức với cuộc sống, chấm điểm ngay, có lời giải
          từng bước. Phụ huynh xem được con học gì, yếu chỗ nào.
        </p>
        <div className="flex gap-3">
          <Link href="/hoc/7" className="rounded bg-indigo-600 px-4 py-2 text-white">Học Toán 7</Link>
          <Link href="/hoc/8" className="rounded bg-indigo-600 px-4 py-2 text-white">Học Toán 8</Link>
        </div>
      </section>
      <section className="rounded border bg-white p-4">
        <p className="text-sm text-slate-500">Ví dụ hiển thị công thức</p>
        <MathText text="Hằng đẳng thức: $(a + b)^2 = a^2 + 2ab + b^2$" />
      </section>
    </div>
  );
}
