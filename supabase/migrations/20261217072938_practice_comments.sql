begin;
create table public.practice_comments (
 user_id uuid not null references auth.users(id) on delete cascade,
 module text not null check (module in ('argument','formal','data','verbal')),
 category text not null check (length(category) between 1 and 300),
 question_id text not null check (length(question_id) between 1 and 300),
 markdown text not null check (length(markdown) between 1 and 100000),
 question_refs jsonb not null default '[]'::jsonb
  check (jsonb_typeof(question_refs)='array' and octet_length(question_refs::text)<=160000),
 deleted boolean not null default false,
 version bigint not null default 1 check (version>=1),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(user_id,module,question_id)
);
create index practice_comments_category_idx on public.practice_comments(user_id,module,category,question_id);
alter table public.practice_comments enable row level security;
revoke all on public.practice_comments from public,anon,authenticated;
grant select,insert,update on public.practice_comments to authenticated;
create policy practice_comments_select on public.practice_comments for select to authenticated using ((select auth.uid())=user_id);
create policy practice_comments_insert on public.practice_comments for insert to authenticated with check ((select auth.uid())=user_id);
create policy practice_comments_update on public.practice_comments for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.stamp_practice_comment() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  new.version:=1;
  new.created_at:=now();
 else
  if new.user_id<>old.user_id or new.module<>old.module or new.question_id<>old.question_id or new.category<>old.category then
   raise exception 'Practice comment identity is immutable';
  end if;
  new.version:=old.version+1;
  new.created_at:=old.created_at;
 end if;
 new.updated_at:=now();
 return new;
end;
$$;
create trigger practice_comment_stamp before insert or update on public.practice_comments for each row execute function public.stamp_practice_comment();
commit;