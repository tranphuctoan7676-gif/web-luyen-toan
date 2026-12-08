import type { Metadata } from "next";
import Link from "next/link";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luyện Toán THCS",
  description: "Luyện bài Toán lớp 7, 8 theo SGK Kết nối tri thức, chấm tự động, phụ huynh theo dõi tiến độ.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3 text-sm">
            <Link href="/" className="font-bold text-indigo-700">Luyện Toán</Link>
            <Link href="/hoc/7">Toán 7</Link>
            <Link href="/hoc/8">Toán 8</Link>
            <Link href="/tai-khoan" className="ml-auto">Tài khoản</Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
