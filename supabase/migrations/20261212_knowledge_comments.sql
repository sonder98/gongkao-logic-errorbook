-- Private, versioned knowledge comments. Independent of question progress.
begin;
create table public.knowledge_comments (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 module text not null check (module in ('argument','formal','data')),
 topic_id text not null check (length(topic_id) between 1 and 300),
 anchor jsonb not null check (jsonb_typeof(anchor)='object' and octet_length(anchor::text)<=160000),
 markdown text not null check (length(markdown) between 1 and 100000),
 deleted boolean not null default false,
 version bigint not null default 1 check (version>=1),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index knowledge_comments_topic_idx on public.knowledge_comments(user_id,module,topic_id,id);
alter table public.knowledge_comments enable row level security;
revoke all on public.knowledge_comments from public,anon,authenticated;
grant select,insert,update on public.knowledge_comments to authenticated;
create policy knowledge_comments_select on public.knowledge_comments for select to authenticated using ((select auth.uid())=user_id);
create policy knowledge_comments_insert on public.knowledge_comments for insert to authenticated with check ((select auth.uid())=user_id);
create policy knowledge_comments_update on public.knowledge_comments for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.stamp_knowledge_comment() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then new.version:=1; new.created_at:=now();
 else
  if new.user_id<>old.user_id or new.id<>old.id or new.module<>old.module or new.topic_id<>old.topic_id then raise exception 'Comment identity is immutable'; end if;
  new.version:=old.version+1; new.created_at:=old.created_at;
 end if;
 new.updated_at:=now(); return new;
end;
$$;
create trigger knowledge_comment_stamp before insert or update on public.knowledge_comments for each row execute function public.stamp_knowledge_comment();
commit;
