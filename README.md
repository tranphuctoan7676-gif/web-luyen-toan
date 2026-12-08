# Luyện Toán THCS

Web luyện bài Toán 7, 8 theo SGK Kết nối tri thức với cuộc sống.

## Chạy thử trên máy

1. Cài Node.js 20 trở lên.
2. Tạo project miễn phí ở https://supabase.com (region Singapore).
3. Mở SQL Editor trong Supabase, dán nội dung `supabase/migrations/0001_profiles.sql`, bấm Run.
4. Copy `.env.example` thành `.env.local`, điền URL và anon key (Project Settings > API).
5. `npm install` rồi `npm run dev`, mở http://localhost:3000

Đăng nhập Google: bật Google trong Supabase > Authentication > Providers.
Tài khoản admin: sau khi đăng ký, vào bảng `profiles` trong Supabase đổi `role` thành `admin`.
