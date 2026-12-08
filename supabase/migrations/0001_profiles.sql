-- Tuần 1: hồ sơ người dùng và phân quyền.
create type public.user_role as enum ('student', 'parent', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'student',
  grade smallint check (grade between 6 and 9),
  book text not null default 'ket-noi-tri-thuc',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Mỗi người chỉ đọc và sửa hồ sơ của mình. Không ai tự đổi role thành admin.
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Tự tạo hồ sơ khi đăng ký. Chỉ nhận role student/parent từ form; admin gán tay trong Supabase.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  requested text := new.raw_user_meta_data ->> 'role';
  requested_grade int := nullif(new.raw_user_meta_data ->> 'grade', '')::int;
begin
  insert into public.profiles (id, full_name, role, grade)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    case when requested = 'parent' then 'parent'::public.user_role else 'student'::public.user_role end,
    case when requested_grade between 6 and 9 then requested_grade else null end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
