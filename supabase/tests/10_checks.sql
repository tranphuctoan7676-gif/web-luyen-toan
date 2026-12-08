-- Mỗi khối dùng assert: sai là dừng với lỗi.
create function pg_temp.expect_error(sql text, needle text) returns void language plpgsql as $$
declare
  ran boolean := false;
begin
  begin
    execute sql;
    ran := true;
  exception when others then
    if sqlerrm not ilike '%' || needle || '%' then
      raise exception 'Lỗi khác mong đợi (cần "%"): %', needle, sqlerrm;
    end if;
  end;
  if ran then
    raise exception 'MONG LỖI "%" nhưng chạy được: %', needle, sql;
  end if;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','admin@x','{"full_name":"Admin","role":"admin","grade":"8"}'),
 ('22222222-2222-2222-2222-222222222222','hs@x','{"full_name":"HS","role":"student","grade":"7"}');

do $$ begin
  -- Đăng ký xin role admin vẫn chỉ thành student.
  assert (select role from public.profiles where id='11111111-1111-1111-1111-111111111111') = 'student', 'tự xin admin được';
end $$;
update public.profiles set role='admin' where id='11111111-1111-1111-1111-111111111111';

-- ===== Admin =====
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) is null as _x \gset
insert into public.questions (id,lesson_id,grade,type,level,content,options,answer,solution,checks,status) values
 ('M1','t8-b06',8,'mcq','nhan_biet','c','["a","b","c","d"]','0','s1','{"sympy":"pass"}','approved'),
 ('S1','t8-b06',8,'short','nhan_biet','c',null,'"2.5"','s2','{"sympy":"pass","ai_review":"pass"}','approved'),
 ('T1','t8-b06',8,'true_false','nhan_biet','c','["a","b","c","d"]','[true,true,false,false]','s3','{"sympy":"pass","ai_review":"pass"}','approved'),
 ('D1','t8-b06',8,'short','nhan_biet','draft',null,'"1"','s','{}','approved');
do $$ begin
  assert (select count(*) from public.questions where status='draft') = 4, 'insert không ép draft';
end $$;
select pg_temp.expect_error($q$update public.questions set status='approved' where id='M1'$q$, 'AI soát');
update public.questions set checks='{"sympy":"pass","ai_review":"pass"}' where id='M1';
update public.questions set status='approved' where id in ('M1','S1','T1');
do $$ begin
  assert (select count(*) from public.questions where status='approved' and reviewed_by is not null) = 3, 'duyệt lỗi';
end $$;
update public.questions set content='c sửa' where id='M1';
do $$ begin
  assert (select status from public.questions where id='M1') = 'draft', 'sửa câu đã duyệt không về draft';
end $$;
update public.questions set status='approved' where id='M1';
select pg_temp.expect_error($q$insert into public.questions (id,lesson_id,grade,type,level,content,answer,solution) values ('X','t7-b06',8,'short','nhan_biet','a','"1"','b')$q$, 'lesson_matches_grade');

-- ===== Khách chưa đăng nhập =====
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false) is null as _x \gset
do $$ begin
  assert (select count(*) from public.questions) = 0, 'khách đọc được bảng questions';
  assert (select count(*) from public.get_questions(array['t8-b06'], 30)) = 3, 'get_questions sai số câu (phải bỏ câu draft)';
  assert (public.check_answer('S1','"2,5"')->>'points')::numeric = 1, 'short 2,5';
  assert (public.check_answer('S1','"2.50"')->>'points')::numeric = 1, 'short 2.50';
  assert (public.check_answer('S1','"abc"')->>'points')::numeric = 0, 'short abc';
  assert (public.check_answer('M1','1')->>'points')::numeric = 0, 'mcq sai';
  assert (public.check_answer('M1','0')->>'points')::numeric = 1, 'mcq đúng';
  assert (public.check_answer('T1','[true,true,false,true]')->>'points')::numeric = 0.75, 'tf 3/4';
  assert (public.submit_attempt('test','t8-cii','[{"question_id":"M1","answer":0},{"question_id":"S1","answer":"2,5"},{"question_id":"T1","answer":[true,false,false,false]},{"question_id":"D1","answer":"1"}]')->>'score')::numeric = 2.75, 'submit khách sai điểm (1 + 1 + 0,75, bỏ câu draft)';
end $$;
select pg_temp.expect_error($q$select public.check_answer('D1','"1"')$q$, 'Không tìm thấy');
select pg_temp.expect_error($q$select public.score_answer(q,'0') from public.questions q$q$, 'permission');

-- ===== Học sinh =====
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false) is null as _x \gset
do $$ begin
  assert (public.submit_attempt('practice','t8-b06','[{"question_id":"M1","answer":0},{"question_id":"M1","answer":1}]')->>'total')::int = 1, 'câu trùng bị tính 2 lần';
  assert (select count(*) from public.attempts) = 1, 'học sinh không thấy lượt làm của mình';
  assert (select count(*) from public.attempt_answers) = 1, 'attempt_answers sai';
  assert (select count(*) from public.profiles) = 1, 'học sinh thấy hồ sơ người khác';
end $$;
select pg_temp.expect_error($q$insert into public.attempts (user_id,mode,scope,score,total) values ('22222222-2222-2222-2222-222222222222','test','t8-b06',10,10)$q$, 'row-level');
select pg_temp.expect_error($q$select public.submit_attempt('test','bad','[{"question_id":"M1","answer":0}]')$q$, 'scope');
reset role;
