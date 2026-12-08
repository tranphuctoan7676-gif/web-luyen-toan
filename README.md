# Luyện Toán THCS

Web luyện bài Toán 7, 8 theo SGK Kết nối tri thức với cuộc sống.

## Cài database Supabase (làm 1 lần)

1. Vào Supabase > SQL Editor > New query.
2. Dán toàn bộ `supabase/migrations/0001_profiles.sql`, bấm **Run**.
3. New query, dán `supabase/migrations/0002_questions.sql`, bấm **Run**.
   Làm tương tự với `0003_attempts.sql` và các file mới hơn, theo thứ tự số.
4. Đăng ký tài khoản trên web, rồi chạy câu sau để thành admin (thay email):
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'email-cua-ban@gmail.com');`

## Chạy trên máy

1. Cài Node.js 20 trở lên.
2. Copy `.env.example` thành `.env.local` (đã có URL và publishable key).
3. `npm install` rồi `npm run dev`, mở http://localhost:3000

Đăng nhập Google: bật Google trong Supabase > Authentication > Sign In / Providers.
Supabase > Authentication > URL Configuration: thêm địa chỉ web (localhost và tên miền thật) vào Redirect URLs.

## Câu hỏi

Định dạng và quy trình duyệt: `docs/question-format.md`. Kiểm tra đáp án bằng SymPy:
`pip install -r scripts/requirements.txt` rồi `python scripts/verify_questions.py content/questions/<file>.json`.
