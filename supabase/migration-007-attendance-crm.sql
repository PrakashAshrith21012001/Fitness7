-- ============================================================================
-- 007 — QR attendance, session ratings, lead follow-ups
--
-- Run once: Supabase dashboard → SQL editor → paste → Run. Safe to re-run.
-- Run after migration-006-nudges.sql.
--
--   checkins          now records HOW someone checked in (door QR, poster, desk)
--   session_feedback  the stars and effort a member gives after a session
--   gym_settings      small key/value store (the current wall-poster QR)
--   lead_events       every call, message and note against an enquiry
--   leads             follow-up date, who is handling it, more sources
-- ============================================================================

-- ---------- attendance ----------
alter table public.checkins add column if not exists source text not null default 'app';
alter table public.checkins drop constraint if exists checkins_source_check;
alter table public.checkins add constraint checkins_source_check check (source in ('app','screen','poster','desk'));
alter table public.checkins add column if not exists marked_by text;
create index if not exists checkins_date on public.checkins (date desc);

-- Attendance is now proved by the QR, so only the server may write it.
-- Members can still read their own history.
drop policy if exists checkins_self on public.checkins;
drop policy if exists checkins_self_read on public.checkins;
create policy checkins_self_read on public.checkins
  for select to authenticated using (member_id = auth.uid());

-- ---------- how was the session? ----------
create table if not exists public.session_feedback (
  member_id  uuid not null references public.members(id) on delete cascade,
  date       date not null,
  stars      smallint not null check (stars between 1 and 5),
  effort     smallint check (effort between 1 and 10),
  note       text,
  created_at timestamptz not null default now(),
  primary key (member_id, date)
);
create index if not exists session_feedback_date on public.session_feedback (date desc);
alter table public.session_feedback enable row level security;   -- server only

-- ---------- settings ----------
create table if not exists public.gym_settings (
  key        text primary key,
  value      jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.gym_settings enable row level security;       -- server only

-- ---------- leads: follow-ups ----------
alter table public.leads add column if not exists follow_up_on date;
alter table public.leads add column if not exists handled_by text;
alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads add constraint leads_source_check
  check (source in ('website','app','walkin','phone','whatsapp','instagram','referral'));
create index if not exists leads_follow_up on public.leads (follow_up_on) where follow_up_on is not null;

create table if not exists public.lead_events (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references public.leads(id) on delete cascade,
  kind       text not null check (kind in ('call','whatsapp','visit','note','status')),
  body       text not null default '',
  by_name    text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists lead_events_lead on public.lead_events (lead_id, created_at desc);
alter table public.lead_events enable row level security;        -- server only

-- ---------- close a gap ----------
-- This view lists every member's name, phone and email. Views skip row level
-- security, and Supabase lets the public key read new views by default, so
-- take that access away. The admin panel uses the secret key and is unaffected.
revoke all on public.admin_member_summary from anon, authenticated;
