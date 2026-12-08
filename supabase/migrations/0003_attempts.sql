-- Tuần 3: học sinh làm bài. Chấm điểm hoàn toàn trong database.
-- Học sinh chỉ lấy câu hỏi qua hàm (không có đáp án); đáp án chỉ trả về sau khi nộp.

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('practice', 'test')),
  scope text not null,
  score numeric not null,
  total int not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz not null default now()
);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id text not null references public.questions (id),
  answer jsonb,
  points numeric not null,
  primary key (attempt_id, question_id)
);

create index attempts_user_time on public.attempts (user_id, finished_at desc);

alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;

-- Chỉ đọc lượt làm của chính mình (admin đọc hết). Ghi chỉ qua hàm submit_attempt.
create policy "attempts_select_own" on public.attempts
  for select using (user_id = auth.uid() or public.is_admin());
create policy "attempt_answers_select_own" on public.attempt_answers
  for select using (
    exists (select 1 from public.attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin()))
  );

-- Điểm 1 câu (0 đến 1).
-- mcq: đúng vị trí đáp án. short: so sánh giá trị số ("2,5" = "2.50").
-- true_false: mỗi ý đúng được 1/4 điểm.
create function public.score_answer(q public.questions, ans jsonb) returns numeric
language plpgsql immutable set search_path = '' as $$
declare
  n int := 0;
  i int;
begin
  if ans is null or jsonb_typeof(ans) = 'null' then
    return 0;
  end if;
  if q.type = 'mcq' then
    return case when jsonb_typeof(ans) = 'number' and ans = q.answer then 1 else 0 end;
  elsif q.type = 'short' then
    begin
      return case
        when replace(trim(ans #>> '{}'), ',', '.')::numeric = (q.answer #>> '{}')::numeric then 1
        else 0 end;
    exception when others then
      return 0;
    end;
  else
    if jsonb_typeof(ans) <> 'array' then
      return 0;
    end if;
    for i in 0..3 loop
      if jsonb_typeof(ans -> i) = 'boolean' and ans -> i = q.answer -> i then
        n := n + 1;
      end if;
    end loop;
    return n / 4.0;
  end if;
end;
$$;

-- Lấy ngẫu nhiên câu đã duyệt của 1 hoặc nhiều bài, KHÔNG kèm đáp án và lời giải.
create function public.get_questions(p_lesson_ids text[], p_limit int default 10)
returns table (id text, lesson_id text, type public.question_type, level public.question_level, content text, options jsonb)
language sql volatile security definer set search_path = '' as $$
  select q.id, q.lesson_id, q.type, q.level, q.content, q.options
  from public.questions q
  where q.lesson_id = any (p_lesson_ids) and q.status = 'approved'
  order by random()
  limit least(greatest(p_limit, 1), 30);
$$;

-- Luyện tập: chấm 1 câu, trả đáp án và lời giải của câu đó.
create function public.check_answer(p_question_id text, p_answer jsonb)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  q public.questions;
begin
  select * into q from public.questions where id = p_question_id and status = 'approved';
  if not found then
    raise exception 'Không tìm thấy câu hỏi';
  end if;
  return jsonb_build_object(
    'points', public.score_answer(q, p_answer),
    'correct_answer', q.answer,
    'solution', q.solution
  );
end;
$$;

-- Nộp bài: chấm toàn bộ, lưu lượt làm nếu đã đăng nhập, trả kết quả từng câu.
-- p_answers = [{"question_id": "...", "answer": ...}, ...]
create function public.submit_attempt(p_mode text, p_scope text, p_answers jsonb, p_started_at timestamptz default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_attempt uuid;
  v_score numeric;
  v_total int;
  v_results jsonb;
begin
  if p_mode not in ('practice', 'test') then
    raise exception 'mode không hợp lệ';
  end if;
  if p_scope !~ '^t[6-9]-(b[0-9]{2}|c[ivx]+)$' then
    raise exception 'scope không hợp lệ';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) not between 1 and 50 then
    raise exception 'Danh sách câu trả lời không hợp lệ';
  end if;

  with given as (
    select distinct on (a.value ->> 'question_id') a.value ->> 'question_id' as qid, a.value -> 'answer' as ans
    from jsonb_array_elements(p_answers) a
  ), scored as (
    select q.id, g.ans, q.answer as correct_answer, q.solution, public.score_answer(q, g.ans) as points
    from given g join public.questions q on q.id = g.qid and q.status = 'approved'
  )
  select coalesce(sum(points), 0), count(*),
         coalesce(jsonb_agg(jsonb_build_object(
           'question_id', id, 'answer', ans, 'points', points,
           'correct_answer', correct_answer, 'solution', solution)), '[]'::jsonb)
  into v_score, v_total, v_results
  from scored;

  if v_total = 0 then
    raise exception 'Không có câu hỏi hợp lệ';
  end if;

  if auth.uid() is not null then
    insert into public.attempts (user_id, mode, scope, score, total, started_at)
    values (auth.uid(), p_mode, p_scope, v_score, v_total,
            least(coalesce(p_started_at, now()), now()))
    returning id into v_attempt;

    insert into public.attempt_answers (attempt_id, question_id, answer, points)
    select v_attempt, r ->> 'question_id', r -> 'answer', (r ->> 'points')::numeric
    from jsonb_array_elements(v_results) r;
  end if;

  return jsonb_build_object('attempt_id', v_attempt, 'score', v_score, 'total', v_total, 'results', v_results);
end;
$$;

-- score_answer chỉ dùng nội bộ.
revoke execute on function public.score_answer(public.questions, jsonb) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.score_answer(public.questions, jsonb) from anon, authenticated';
  end if;
end $$;
