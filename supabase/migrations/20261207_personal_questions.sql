-- Independent personal bank; no existing tables or policies modified.
begin;
create table if not exists public.personal_questions (
 user_id uuid not null references auth.users(id) on delete cascade,
 id text not null,
 module text not null check(module in ('argument','formal','verbal')),
 category text not null check(length(btrim(category)) between 1 and 300),
 title text not null default '' check(length(title)<=300),
 stem text not null check(length(btrim(stem)) between 1 and 30000),
 ask text not null check(length(btrim(ask)) between 1 and 5000),
 options text[] not null check(cardinality(options) between 2 and 5 and array_position(options,null) is null and array_position(options,'') is null),
 answer text not null check(length(answer)=1 and position(answer in left('ABCDE',cardinality(options)))>0),
 analysis text not null default '' check(length(analysis)<=100000),
 deleted boolean not null default false,
 version bigint not null default 1 check(version>=1),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(user_id,id),
 check(id ~ ('^'||module||'-personal-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
);
alter table public.personal_questions enable row level security;
revoke all on public.personal_questions from anon, authenticated;
grant select,insert,update on public.personal_questions to authenticated;
drop policy if exists personal_questions_select on public.personal_questions;
create policy personal_questions_select on public.personal_questions for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists personal_questions_insert on public.personal_questions;
create policy personal_questions_insert on public.personal_questions for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists personal_questions_update on public.personal_questions;
create policy personal_questions_update on public.personal_questions for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create or replace function public.stamp_personal_question() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then new.version:=1;new.created_at:=now();
 else
  if new.user_id<>old.user_id or new.id<>old.id or new.module<>old.module then raise exception 'Personal question identity is immutable';end if;
  new.version:=old.version+1;new.created_at:=old.created_at;
 end if;
 new.updated_at:=now();return new;
end;
$$;
drop trigger if exists personal_question_stamp on public.personal_questions;
create trigger personal_question_stamp before insert or update on public.personal_questions for each row execute function public.stamp_personal_question();
commit;
