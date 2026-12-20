-- Run only in an empty scratch PostgreSQL database.
create role authenticated;
create role anon;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as
  $$select current_setting('test.jwt')::jsonb$$;
grant usage on schema auth to authenticated;
\ir ../../../docs/voice-history.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set role anon;
do $$begin
  perform * from public.voice_transcripts;
  raise exception 'anon could read';
exception when insufficient_privilege then null; end$$;
set role authenticated;
set test.jwt = '{"is_anonymous":false}';
set test.uid = '00000000-0000-0000-0000-000000000001';
insert into public.voice_transcripts(transcript) values ('one');
do $$begin
  insert into public.voice_transcripts (user_id,transcript) values ('00000000-0000-0000-0000-000000000002','spoof');
  raise exception 'could override owner';
exception when insufficient_privilege then null; end$$;
set test.uid = '00000000-0000-0000-0000-000000000002';
do $$begin
  if exists (select from public.voice_transcripts) then raise exception 'cross account read'; end if;
end$$;
insert into public.voice_transcripts(transcript) values ('two');
delete from public.voice_transcripts;
set test.uid = '00000000-0000-0000-0000-000000000001';
do $$begin
  if (select count(*) from public.voice_transcripts where transcript = 'one') <> 1 then
    raise exception 'cross account delete';
  end if;
end$$;
set test.jwt = '{"is_anonymous":true}';
do $$begin
  if exists (select from public.voice_transcripts) then raise exception 'anonymous session could read'; end if;
  insert into public.voice_transcripts(transcript) values ('anonymous');
  raise exception 'anonymous session could write';
exception when insufficient_privilege then null; end$$;
reset role;
delete from auth.users;
do $$begin
  if exists (select from public.voice_transcripts) then raise exception 'orphan transcript'; end if;
end$$;
