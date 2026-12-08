-- Tuần 2: ngân hàng câu hỏi. Chỉ admin đọc/ghi trực tiếp.
-- Học sinh sẽ lấy câu hỏi qua hàm security definer (tuần 3), không bao giờ thấy đáp án trước khi nộp.

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create type public.question_type as enum ('mcq', 'true_false', 'short');
create type public.question_level as enum ('nhan_biet', 'thong_hieu', 'van_dung', 'van_dung_cao');
create type public.question_status as enum ('draft', 'approved', 'rejected');

create table public.questions (
  id text primary key,
  lesson_id text not null check (lesson_id ~ '^t[6-9]-b[0-9]{2}$'),
  grade smallint not null check (grade between 6 and 9),
  type public.question_type not null,
  level public.question_level not null,
  content text not null check (length(trim(content)) > 0),
  options jsonb,
  answer jsonb not null,
  solution text not null check (length(trim(solution)) > 0),
  verify jsonb,
  checks jsonb not null default '{}'::jsonb,
  source text not null default 'ai',
  status public.question_status not null default 'draft',
  review_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Mã lớp trong lesson_id phải khớp cột grade (t8-b06 thì grade = 8).
  constraint lesson_matches_grade check (substring(lesson_id from 2 for 1)::int = grade)
);

create index questions_lesson_status on public.questions (lesson_id, status);

alter table public.questions enable row level security;

create policy "questions_admin_all" on public.questions
  for all using (public.is_admin()) with check (public.is_admin());

-- Luật duyệt: câu mới luôn là draft; chỉ duyệt được khi đã qua máy kiểm (SymPy)
-- và AI soát lại; ghi lại ai duyệt, lúc nào. Sửa nội dung câu đã duyệt thì quay về draft.
create function public.questions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.reviewed_by := null;
    new.reviewed_at := null;
    return new;
  end if;

  new.updated_at := now();

  if (new.content, new.options, new.answer, new.solution, new.lesson_id, new.type)
     is distinct from (old.content, old.options, old.answer, old.solution, old.lesson_id, old.type)
     and new.status = 'approved' then
    new.status := 'draft';
  end if;

  if new.status = 'approved' and old.status is distinct from 'approved' then
    if coalesce(new.checks ->> 'sympy', '') not in ('pass', 'not_applicable') then
      raise exception 'Chưa qua kiểm tra SymPy (checks.sympy phải là pass hoặc not_applicable)';
    end if;
    if coalesce(new.checks ->> 'ai_review', '') <> 'pass' then
      raise exception 'Chưa qua lượt AI soát lại (checks.ai_review phải là pass)';
    end if;
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;

  if new.status <> 'approved' and old.status = 'approved' then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  end if;

  return new;
end;
$$;

create trigger questions_guard
  before insert or update on public.questions
  for each row execute function public.questions_guard();
