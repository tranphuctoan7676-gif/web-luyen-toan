# Web luyện Toán THCS

@AGENTS.md

## Sản phẩm
Web luyện bài và kiểm tra cho học sinh, có tài khoản phụ huynh theo dõi tiến độ.
MVP: Toán 7 và Toán 8, SGK **Kết nối tri thức với cuộc sống**. Spec: docs/spec.md

## Stack
Next.js 16 (App Router, TypeScript, `src/proxy.ts` thay cho middleware) · Tailwind 4
Supabase (Auth, Postgres, RLS) · KaTeX · sau này: PayOS, Resend · deploy Vercel

## Lệnh
- `npm run dev` / `npm run build` / `npm run lint`
- `npm run check:content` kiểm tra khung chương trình trong content/curriculum
- `npm run check:questions` kiểm tra file câu hỏi (cùng luật với trang admin)
- `python scripts/verify_questions.py <file> --write` máy tính lại đáp án bằng SymPy
- Migration: `supabase/migrations/*.sql`, Toàn dán vào SQL Editor (session cloud không vào được supabase.co)
- `bash supabase/tests/run.sh` chạy mọi migration + test RLS/chấm điểm trên Postgres 16 tạm. Thêm test vào supabase/tests/10_checks.sql khi đổi SQL.

## Cấu trúc
- `content/curriculum/toan-{6,7,8,9}.json` mục lục SGK (chương, bài, trang). Nguồn duy nhất về khung bài.
- `src/lib/curriculum.ts` đọc khung chương trình · `src/lib/supabase/` client server/browser
- `src/app/hoc/[lop]` danh mục bài · `src/app/dang-nhap` đăng nhập/đăng ký · `src/app/tai-khoan`
- `src/components/MathText.tsx` hiển thị $...$ bằng KaTeX
- `content/questions/*.json` câu hỏi gốc, định dạng ở docs/question-format.md. File `t{lop}-c{so}.json` = 1 chương (vd t6-c1)
- `src/lib/questions.ts` luật kiểm tra câu hỏi · `src/app/admin` ngân hàng câu, nhập, duyệt
- Làm bài: `/hoc/[lop]/bai/[so]` luyện tập (components/quiz/Practice), `/hoc/[lop]/chuong/[ma]` kiểm tra 15 phút (TimedTest)
- Chấm điểm chỉ trong SQL: get_questions (không đáp án), check_answer, submit_attempt, score_answer (0003)
- Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Không bao giờ dùng secret key.

## Quy ước
- Giao diện tiếng Việt, đường dẫn tiếng Việt không dấu (/hoc, /dang-nhap). Code tiếng Anh.
- Đáp án chỉ chấm trên server, không gửi xuống client trước khi nộp bài.
- Mọi bảng bật RLS. Không commit file .env.
- Mobile-first. Mỗi lần làm 1 tính năng, `npm run build` qua rồi mới commit.

## Nội dung (bắt buộc, ưu tiên số 1: chính xác tuyệt đối)
- Bám Chương trình GDPT 2018 môn Toán và mục lục SGK Kết nối tri thức trong content/curriculum.
- Không sửa tên chương/bài/trang nếu không đối chiếu lại với SGK (PDF trong project files).
- Mỗi câu hỏi gắn đúng 1 lesson id (vd `t8-b06`); không dùng kiến thức của bài/lớp sau.
- Câu hỏi mới luôn ở status `draft`. Chỉ admin (Toàn) duyệt mới thành `approved`.
- Đáp số phải được kiểm tra bằng script (SymPy) và một lượt AI giải lại độc lập trước khi duyệt.
- Thuật ngữ theo sách mới: Pythagore, Thalès, Euclid, số hữu tỉ, số thực, luỹ thừa...

## Tiến độ
- [x] Tuần 1 Nền móng: khung Next.js, Supabase auth, bảng profiles, khung chương trình Toán 7, 8
- [x] Tuần 2 Nội dung: bảng questions, trang admin nhập JSON, duyệt câu, script SymPy
- [x] Tuần 3 Làm bài: luyện tập, kiểm tra, chấm điểm, lời giải
- [ ] Tuần 4 Tiến độ và phụ huynh
- [ ] Tuần 5 Thu tiền (PayOS)
- [ ] Tuần 6 Ra mắt
