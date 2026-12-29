-- ============================================================================
-- Fitness 7 Gym Unisex — database schema
--
-- Run ONCE: Supabase dashboard → SQL editor → paste → Run.
-- Safe to re-run (every statement is idempotent).
--
-- Model: one row in `members` per auth user (created by trigger), one table per
-- thing a member does (check-ins, weights, class follows, trek reservations,
-- food logs). RLS: a member can only see and change rows where the member id
-- equals auth.uid(). `leads` and `api_usage` are written only by the site's
-- server (secret key, which bypasses RLS).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- members — 1:1 with auth.users
-- ----------------------------------------------------------------------------
create table if not exists public.members (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null default '',
  phone         text,
  email         text,
  provider      text not null default 'phone' check (provider in ('phone','google','apple','email')),
  goal          text check (goal in ('strength','fat-loss','trek','general')),
  slot          text check (slot in ('early','morning','ladies','evening')),
  plan_id       text,
  plan_name     text,
  renews_on     date,
  joined_on     date not null default current_date,
  onboarded     boolean not null default false,
  treks_done    int  not null default 0,
  -- "Your numbers" (optional; used for the daily kcal / protein target)
  height_cm     smallint check (height_cm between 120 and 230),
  age           smallint check (age between 13 and 90),
  sex           text check (sex in ('male','female')),
  activity      text check (activity in ('gym3','gym5','trek')),
  hide_calories boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.notification_prefs (
  member_id uuid primary key references public.members(id) on delete cascade,
  classes   boolean not null default true,
  treks     boolean not null default true,
  renewals  boolean not null default true
);

-- ----------------------------------------------------------------------------
-- what a member does
-- ----------------------------------------------------------------------------
create table if not exists public.checkins (
  member_id  uuid not null references public.members(id) on delete cascade,
  date       date not null,
  created_at timestamptz not null default now(),
  primary key (member_id, date)
);

create table if not exists public.weights (
  member_id uuid not null references public.members(id) on delete cascade,
  date      date not null,
  kg        numeric(5,1) not null check (kg between 30 and 250),
  primary key (member_id, date)
);

create table if not exists public.class_follows (
  member_id  uuid not null references public.members(id) on delete cascade,
  class_id   text not null,
  created_at timestamptz not null default now(),
  primary key (member_id, class_id)
);

create table if not exists public.trek_reservations (
  member_id  uuid not null references public.members(id) on delete cascade,
  trek_id    text not null,
  status     text not null default 'held' check (status in ('held','confirmed','cancelled')),
  created_at timestamptz not null default now(),
  primary key (member_id, trek_id)
);

-- ----------------------------------------------------------------------------
-- website enquiry form — server-only
-- ----------------------------------------------------------------------------
create table if not exists public.leads (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null,
  interest   text,
  message    text,
  source     text not null default 'website' check (source in ('website','app')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- food logs
-- ----------------------------------------------------------------------------
create table if not exists public.food_logs (
  id            uuid primary key,                 -- generated on the phone so an offline add can be retried safely
  member_id     uuid not null references public.members(id) on delete cascade,
  date          date not null,
  meal          text not null check (meal in ('breakfast','morning_snack','lunch','snacks','dinner')),
  name          text not null,
  food_id       text,                             -- shared/foods.ts id when matched, else null
  grams         numeric(7,1) not null check (grams > 0),
  portion_label text,
  kcal          numeric(7,1) not null check (kcal >= 0),
  protein_g     numeric(6,1) not null default 0,
  carbs_g       numeric(6,1) not null default 0,
  fat_g         numeric(6,1) not null default 0,
  confidence    numeric(3,2) not null default 1 check (confidence between 0 and 1),
  source        text not null check (source in ('table','model','photo')),
  logged_at     timestamptz not null default now(),
  deleted_at    timestamptz
);
create index if not exists food_logs_member_date on public.food_logs (member_id, date);

-- ----------------------------------------------------------------------------
-- API usage — rate limits and token accounting for the food routes
-- ----------------------------------------------------------------------------
create table if not exists public.api_usage (
  member_id     uuid not null references public.members(id) on delete cascade,
  date          date not null,
  kind          text not null check (kind in ('food_text','food_photo')),
  count         int  not null default 0,
  input_tokens  int  not null default 0,
  output_tokens int  not null default 0,
  primary key (member_id, date, kind)
);

-- ----------------------------------------------------------------------------
-- updated_at
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists members_touch on public.members;
create trigger members_touch before update on public.members
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- a members row for every new auth user
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (id, phone, email, provider)
  values (
    new.id,
    new.phone,
    new.email,
    case
      when new.phone is not null then 'phone'
      when coalesce(new.raw_app_meta_data->>'provider', '') = 'google' then 'google'
      when coalesce(new.raw_app_meta_data->>'provider', '') = 'apple'  then 'apple'
      else 'email'
    end
  )
  on conflict (id) do nothing;
  insert into public.notification_prefs (member_id) values (new.id)
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row-level security
-- ----------------------------------------------------------------------------
alter table public.members            enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.checkins           enable row level security;
alter table public.weights            enable row level security;
alter table public.class_follows      enable row level security;
alter table public.trek_reservations  enable row level security;
alter table public.food_logs          enable row level security;
alter table public.api_usage          enable row level security;
alter table public.leads              enable row level security;

-- members: own row only
drop policy if exists members_self on public.members;
create policy members_self on public.members
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- every per-member table gets the same policy
do $$
declare t text;
begin
  foreach t in array array['notification_prefs','checkins','weights','class_follows','trek_reservations','food_logs']
  loop
    execute format('drop policy if exists %I_self on public.%I', t, t);
    execute format(
      'create policy %I_self on public.%I for all to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid())',
      t, t
    );
  end loop;
end $$;

-- api_usage: a member may read their own counters; only the server writes
drop policy if exists api_usage_read on public.api_usage;
create policy api_usage_read on public.api_usage
  for select to authenticated using (member_id = auth.uid());

-- leads: RLS on with NO policy for anon/authenticated → only the service role
-- (which bypasses RLS) can insert or read. That is the intent.

-- ----------------------------------------------------------------------------
-- atomic daily counter used by /api/food/*  (called with the secret key)
-- returns the new count for today; the caller compares it with the limit
-- ----------------------------------------------------------------------------
create or replace function public.bump_api_usage(
  p_member uuid, p_kind text, p_in int default 0, p_out int default 0
) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  insert into public.api_usage (member_id, date, kind, count, input_tokens, output_tokens)
  values (p_member, current_date, p_kind, 1, p_in, p_out)
  on conflict (member_id, date, kind) do update
    set count         = api_usage.count + 1,
        input_tokens  = api_usage.input_tokens  + excluded.input_tokens,
        output_tokens = api_usage.output_tokens + excluded.output_tokens
  returning count into c;
  return c;
end $$;

-- grant nothing extra: the server calls this with the secret key.
revoke execute on function public.bump_api_usage(uuid, text, int, int) from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 002 — water + activity logging, reminder prefs
-- ----------------------------------------------------------------------------
alter table public.members add column if not exists water_goal_ml int check (water_goal_ml between 500 and 6000);
alter table public.members add column if not exists glass_ml int not null default 250 check (glass_ml in (200, 250, 300, 500));

alter table public.notification_prefs add column if not exists meals boolean not null default true;
alter table public.notification_prefs add column if not exists water boolean not null default true;

create table if not exists public.water_logs (
  member_id uuid not null references public.members(id) on delete cascade,
  date      date not null,
  ml        int  not null default 0 check (ml between 0 and 10000),
  updated_at timestamptz not null default now(),
  primary key (member_id, date)
);

create table if not exists public.activity_logs (
  id          uuid primary key,                 -- generated on the phone
  member_id   uuid not null references public.members(id) on delete cascade,
  date        date not null,
  activity_id text not null,
  name        text not null,
  minutes     int  not null check (minutes between 1 and 720),
  kcal        int  not null check (kcal >= 0),
  logged_at   timestamptz not null default now(),
  deleted_at  timestamptz
);
create index if not exists activity_logs_member_date on public.activity_logs (member_id, date);

alter table public.water_logs    enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists water_logs_self on public.water_logs;
create policy water_logs_self on public.water_logs
  for all to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

drop policy if exists activity_logs_self on public.activity_logs;
create policy activity_logs_self on public.activity_logs
  for all to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 003 — admin area
-- ----------------------------------------------------------------------------
-- ---------- staff (web admin) ----------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '',
  email      text not null,
  role       text not null default 'admin' check (role in ('owner','admin','coach')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;   -- no policies: service role only

-- ---------- treks as content ----------
create table if not exists public.treks (
  id               text primary key,                       -- slug, e.g. yercaud-oct-2026
  title            text not null,
  location         text not null,
  date             date not null,
  duration_text    text not null default 'Day trip',
  meeting_point    text not null default 'Fitness 7 Gym',
  difficulty       text not null default 'Moderate' check (difficulty in ('Easy','Moderate','Challenging')),
  distance_km      numeric(5,1) not null default 0,
  altitude_m       int not null default 0,
  price_inr        int not null default 0,
  member_price_inr int not null default 0,
  slots_total      int not null default 20 check (slots_total between 1 and 500),
  summary          text not null default '',
  highlights       text[] not null default '{}',
  includes         text[] not null default '{}',
  cover_url        text,
  gallery          text[] not null default '{}',
  status           text not null default 'draft' check (status in ('draft','published','cancelled')),
  created_by       uuid,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
drop trigger if exists treks_touch on public.treks;
create trigger treks_touch before update on public.treks
  for each row execute function public.touch_updated_at();

alter table public.treks enable row level security;
drop policy if exists treks_public_read on public.treks;
create policy treks_public_read on public.treks
  for select to anon, authenticated using (status = 'published');

alter table public.trek_reservations add column if not exists note text;
alter table public.trek_reservations add column if not exists updated_at timestamptz not null default now();

-- ---------- announcements ----------
create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text not null default '',
  starts_on  date not null default current_date,
  ends_on    date not null default current_date + 14,
  audience   text not null default 'both' check (audience in ('app','site','both')),
  link_url   text,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
drop policy if exists announcements_public_read on public.announcements;
create policy announcements_public_read on public.announcements
  for select to anon, authenticated using (current_date between starts_on and ends_on);

-- ---------- leads: status + note ----------
alter table public.leads add column if not exists status text not null default 'new' check (status in ('new','contacted','joined','lost'));
alter table public.leads add column if not exists note text;
alter table public.leads add column if not exists updated_at timestamptz not null default now();

-- ---------- member notes (staff only) ----------
create table if not exists public.member_notes (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members(id) on delete cascade,
  author     uuid,
  author_name text not null default '',
  body       text not null,
  created_at timestamptz not null default now()
);
create index if not exists member_notes_member on public.member_notes (member_id, created_at desc);
alter table public.member_notes enable row level security;   -- service role only

-- ---------- member list view for the admin ----------
create or replace view public.admin_member_summary as
select
  m.id, m.name, m.phone, m.email, m.goal, m.slot, m.plan_id, m.plan_name, m.renews_on, m.joined_on, m.onboarded,
  (select max(c.date) from public.checkins c where c.member_id = m.id)                      as last_checkin,
  (select count(*) from public.checkins c where c.member_id = m.id)                         as checkin_count,
  (select count(*) from public.checkins c where c.member_id = m.id and c.date >= current_date - 30) as checkins_30d,
  (select w.kg from public.weights w where w.member_id = m.id order by w.date desc limit 1) as latest_kg,
  (select max(f.date) from public.food_logs f where f.member_id = m.id and f.deleted_at is null) as last_food
from public.members m;

-- ---------- storage: public media bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
-- inserts/updates/deletes: service role only (via /api/admin/upload)

-- ============================================================================
-- 005 — renewals & billing (memberships, payments, receipts, reminders)
-- ============================================================================

create table if not exists public.memberships (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid not null references public.members(id) on delete cascade,
  plan_id     text not null,
  plan_name   text not null,
  price_inr   int  not null default 0 check (price_inr >= 0),
  starts_on   date not null,
  ends_on     date not null,
  status      text not null default 'active' check (status in ('active','cancelled')),
  created_by  uuid,
  created_at  timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists memberships_member on public.memberships (member_id, ends_on desc);
create index if not exists memberships_ends on public.memberships (ends_on) where status = 'active';

create table if not exists public.payments (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid not null references public.members(id) on delete cascade,
  membership_id    uuid references public.memberships(id) on delete set null,
  amount_inr       int  not null check (amount_inr >= 0),
  method           text not null default 'upi_desk' check (method in ('upi_desk','cash','card','upi_link','autopay','other')),
  reference        text,
  note             text,
  paid_on          date not null default ((now() at time zone 'Asia/Kolkata')::date),
  receipt_no       text not null unique,
  public_token     uuid not null default gen_random_uuid() unique,
  recorded_by      uuid,
  recorded_by_name text not null default '',
  voided           boolean not null default false,
  voided_at        timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists payments_paid_on on public.payments (paid_on desc);
create index if not exists payments_member on public.payments (member_id, paid_on desc);

create table if not exists public.reminders (
  id            uuid primary key default gen_random_uuid(),
  member_id     uuid not null references public.members(id) on delete cascade,
  step          text not null check (step in ('t-7','t-3','due','grace','lapsed','winback','receipt','nudge')),
  channel       text not null default 'whatsapp_manual' check (channel in ('whatsapp_manual','whatsapp_api','push','sms')),
  for_end       date,              -- the end date the reminder was about
  sent_by       uuid,
  sent_by_name  text not null default '',
  sent_at       timestamptz not null default now()
);
create index if not exists reminders_member on public.reminders (member_id, sent_at desc);

-- receipt numbers: one running counter per Indian financial year (Apr–Mar)
create table if not exists public.receipt_counters (
  fy   text primary key,
  last int  not null default 0
);

alter table public.memberships      enable row level security;
alter table public.payments         enable row level security;
alter table public.reminders        enable row level security;
alter table public.receipt_counters enable row level security;   -- server only

drop policy if exists memberships_self_read on public.memberships;
create policy memberships_self_read on public.memberships for select to authenticated using (member_id = auth.uid());
drop policy if exists payments_self_read on public.payments;
create policy payments_self_read on public.payments for select to authenticated using (member_id = auth.uid() and not voided);

-- ---------------------------------------------------------------------------
-- record_payment: membership + payment + receipt number + members sync, atomically
-- ---------------------------------------------------------------------------
create or replace function public.record_payment(
  p_member uuid, p_plan_id text, p_plan_name text, p_price int,
  p_starts date, p_ends date,
  p_amount int, p_method text, p_reference text, p_note text, p_paid_on date,
  p_staff uuid, p_staff_name text
) returns table (payment_id uuid, receipt_no text, public_token uuid, membership_id uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  y int := extract(year from p_paid_on);
  v_fy text := case when extract(month from p_paid_on) >= 4
                  then y::text || '-' || lpad(((y + 1) % 100)::text, 2, '0')
                  else (y - 1)::text || '-' || lpad((y % 100)::text, 2, '0') end;
  v_n int;
  v_ms uuid;
  v_pay uuid;
  v_no text;
  v_tok uuid;
begin
  insert into public.receipt_counters (fy, last) values (v_fy, 1)
    on conflict (fy) do update set last = public.receipt_counters.last + 1
    returning public.receipt_counters.last into v_n;
  v_no := 'F7/' || v_fy || '/' || lpad(v_n::text, 4, '0');

  insert into public.memberships (member_id, plan_id, plan_name, price_inr, starts_on, ends_on, created_by)
    values (p_member, p_plan_id, p_plan_name, p_price, p_starts, p_ends, p_staff)
    returning id into v_ms;

  insert into public.payments (member_id, membership_id, amount_inr, method, reference, note, paid_on, receipt_no, recorded_by, recorded_by_name)
    values (p_member, v_ms, p_amount, p_method, nullif(p_reference, ''), nullif(p_note, ''), p_paid_on, v_no, p_staff, coalesce(p_staff_name, ''))
    returning id, payments.public_token into v_pay, v_tok;

  update public.members
     set plan_id = p_plan_id, plan_name = p_plan_name,
         renews_on = greatest(p_ends, coalesce((select max(m.ends_on) from public.memberships m where m.member_id = p_member and m.status = 'active'), p_ends)),
         updated_at = now()
   where id = p_member;

  return query select v_pay, v_no, v_tok, v_ms;
end $$;

-- void a payment (wrong entry): cancels its membership and recomputes the end date
create or replace function public.void_payment(p_payment uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_member uuid; v_ms uuid; v_end date; v_plan text; v_name text;
begin
  update public.payments set voided = true, voided_at = now() where id = p_payment and not voided
    returning member_id, membership_id into v_member, v_ms;
  if v_member is null then return; end if;
  if v_ms is not null then update public.memberships set status = 'cancelled' where id = v_ms; end if;
  select m.ends_on, m.plan_id, m.plan_name into v_end, v_plan, v_name
    from public.memberships m where m.member_id = v_member and m.status = 'active'
    order by m.ends_on desc limit 1;
  update public.members
     set renews_on = v_end, plan_id = coalesce(v_plan, plan_id), plan_name = coalesce(v_name, plan_name), updated_at = now()
   where id = v_member;
end $$;

revoke all on function public.record_payment(uuid, text, text, int, date, date, int, text, text, text, date, uuid, text) from public, anon, authenticated;
revoke all on function public.void_payment(uuid) from public, anon, authenticated;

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

-- ============================================================================
-- 008 — speed
--
-- Run once: Supabase dashboard → SQL editor → paste → Run. Safe to re-run.
-- Run after migration-007-attendance-crm.sql.
-- Changes no data. The site works without it, only slower.
-- ============================================================================

-- ---------- indexes for what the pages look up, sort by and join on ----------
create index if not exists members_phone        on public.members (phone);
create index if not exists members_renews_on    on public.members (renews_on);
create index if not exists members_joined_on    on public.members (joined_on);
create index if not exists leads_status         on public.leads (status);
create index if not exists leads_created        on public.leads (created_at desc);
create index if not exists trek_reservations_trek on public.trek_reservations (trek_id, created_at);
create index if not exists treks_status_date    on public.treks (status, date);

-- ---------- member list: read each member's visits once, not three times ----------
create or replace view public.admin_member_summary as
select
  m.id, m.name, m.phone, m.email, m.goal, m.slot, m.plan_id, m.plan_name, m.renews_on, m.joined_on, m.onboarded,
  c.last_checkin,
  c.checkin_count,
  c.checkins_30d,
  (select w.kg from public.weights w where w.member_id = m.id order by w.date desc limit 1) as latest_kg,
  (select max(f.date) from public.food_logs f where f.member_id = m.id and f.deleted_at is null) as last_food
from public.members m
cross join lateral (
  select max(k.date) as last_checkin, count(*) as checkin_count, count(*) filter (where k.date >= current_date - 30) as checkins_30d
  from public.checkins k where k.member_id = m.id
) c;
revoke all on public.admin_member_summary from anon, authenticated;

-- ---------- how many different members came since a date ----------
create or replace function public.active_members(p_since date) returns bigint
language sql stable set search_path = public as $$
  select count(distinct member_id) from public.checkins where date >= p_since;
$$;

-- ---------- the whole Reports page in one trip ----------
create or replace function public.gym_report(p_from date, p_to date, p_today date) returns jsonb
language sql stable set search_path = public as $$
with
v as (select * from public.checkins where date between p_from and p_to),
p as (
  select x.amount_inr, x.method, x.paid_on, coalesce(ms.plan_name, 'Other') as plan
  from public.payments x left join public.memberships ms on ms.id = x.membership_id
  where not x.voided and x.paid_on between p_from and p_to
),
j as (
  select m.id, m.name, m.phone, m.joined_on, m.plan_name, m.renews_on from public.members m
  where m.joined_on between p_from and p_to
    and not (m.phone is null and m.plan_id is null and exists (select 1 from public.staff s where s.user_id = m.id))
),
l as (
  select source, status from public.leads
  where created_at >= (p_from::timestamp at time zone 'Asia/Kolkata') and created_at < ((p_to + 1)::timestamp at time zone 'Asia/Kolkata')
),
r as (select * from public.session_feedback where date between p_from and p_to),
e as (
  select a.member_id, a.starts_on from public.memberships a
  where a.status = 'active' and a.ends_on between p_from and least(p_to, p_today - 1)
)
select jsonb_build_object(
  'visits', (select count(*) from v),
  'visitDays', coalesce((select jsonb_agg(jsonb_build_object('date', d.date, 'value', d.n) order by d.date) from (select date, count(*) n from v group by date) d), '[]'),
  'hours', coalesce((select jsonb_object_agg(h.h, h.n) from (select extract(hour from created_at at time zone 'Asia/Kolkata')::int h, count(*) n from v where source <> 'app' group by 1) h), '{}'),
  'regulars', coalesce((select jsonb_agg(jsonb_build_object('id', t.member_id, 'name', m.name, 'value', t.n) order by t.n desc, m.name, t.member_id)
     from (select v.member_id, count(*) n from v join public.members mm on mm.id = v.member_id group by v.member_id, mm.name order by n desc, mm.name, v.member_id limit 8) t join public.members m on m.id = t.member_id), '[]'),
  'payments', (select count(*) from p),
  'taken', (select coalesce(sum(amount_inr), 0) from p),
  'moneyDays', coalesce((select jsonb_agg(jsonb_build_object('date', d.paid_on, 'value', d.s) order by d.paid_on) from (select paid_on, sum(amount_inr) s from p group by paid_on) d), '[]'),
  'plans', coalesce((select jsonb_agg(jsonb_build_object('label', d.plan, 'value', d.s) order by d.s desc, d.plan) from (select plan, sum(amount_inr) s from p group by plan) d), '[]'),
  'methods', coalesce((select jsonb_agg(jsonb_build_object('label', d.method, 'value', d.s) order by d.s desc, d.method) from (select method, sum(amount_inr) s from p group by method) d), '[]'),
  'joined', (select count(*) from j),
  'joiners', coalesce((select jsonb_agg(to_jsonb(d) order by d.joined_on desc, d.id) from (select * from j order by joined_on desc, id limit 12) d), '[]'),
  'leads', (select count(*) from l),
  'leadsJoined', (select count(*) from l where status = 'joined'),
  'sources', coalesce((select jsonb_agg(jsonb_build_object('label', d.source, 'value', d.n) order by d.n desc, d.source) from (select source, count(*) n from l group by source) d), '[]'),
  'ratings', (select count(*) from r),
  'stars', (select avg(stars) from r),
  'starCounts', coalesce((select jsonb_object_agg(d.stars, d.n) from (select stars, count(*) n from r group by stars) d), '{}'),
  'notes', coalesce((select jsonb_agg(jsonb_build_object('id', d.member_id, 'date', d.date, 'name', d.name, 'stars', d.stars, 'note', d.note) order by d.date desc, d.member_id)
     from (select r.member_id, r.date, r.stars, r.note, m.name from r join public.members m on m.id = r.member_id where r.note is not null order by r.date desc, r.member_id limit 5) d), '[]'),
  'ended', (select count(*) from e),
  'renewed', (select count(*) from e where exists (select 1 from public.memberships b where b.member_id = e.member_id and b.status = 'active' and b.starts_on > e.starts_on)),
  'running', (select count(*) from public.members where renews_on >= p_today)
);
$$;

-- ---------- Dues: each member ending soon with their later payments and reminders, one trip ----------
create or replace function public.dues_board(p_today date) returns jsonb
language sql stable set search_path = public as $$
select coalesce(jsonb_agg(to_jsonb(x) order by x.renews_on, x.id), '[]') from (
  select m.id, m.name, m.phone, m.plan_id, m.plan_name, m.renews_on,
    (select max(c.date) from public.checkins c where c.member_id = m.id) as last_checkin,
    (select max(b.ends_on) from public.memberships b where b.member_id = m.id and b.status = 'active') as paid_end,
    (select jsonb_build_object('step', r.step, 'sent_at', r.sent_at, 'by', r.sent_by_name) from public.reminders r
      where r.member_id = m.id and r.sent_at >= p_today - 120 order by r.sent_at desc limit 1) as last_reminder,
    coalesce((select jsonb_agg(distinct r.step) from public.reminders r
      where r.member_id = m.id and r.for_end = m.renews_on and r.sent_at >= p_today - 120), '[]') as steps_sent
  from public.members m where m.renews_on between p_today - 90 and p_today + 7
) x;
$$;

-- ---------- the money and renewal figures on Today and Dues ----------
create or replace function public.renewal_stats(p_today date) returns jsonb
language sql stable set search_path = public as $$
with e as (select member_id, starts_on from public.memberships where status = 'active' and ends_on >= p_today - 30 and ends_on < p_today),
     p as (select amount_inr, paid_on from public.payments where not voided and paid_on >= date_trunc('month', p_today)::date)
select jsonb_build_object(
  'due', (select count(*) from e),
  'renewed', (select count(*) from e where exists (select 1 from public.memberships b where b.member_id = e.member_id and b.status = 'active' and b.starts_on > e.starts_on)),
  'collectedToday', (select coalesce(sum(amount_inr), 0) from p where paid_on = p_today),
  'collectedMonth', (select coalesce(sum(amount_inr), 0) from p),
  'weekPlans', coalesce((select jsonb_agg(plan_id) from public.members where renews_on between p_today and p_today + 7), '[]')
);
$$;

-- only the site's server may run these
revoke all on function public.active_members(date) from public, anon, authenticated;
revoke all on function public.gym_report(date, date, date) from public, anon, authenticated;
revoke all on function public.dues_board(date) from public, anon, authenticated;
revoke all on function public.renewal_stats(date) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.active_members(date) to service_role;
    grant execute on function public.gym_report(date, date, date) to service_role;
    grant execute on function public.dues_board(date) to service_role;
    grant execute on function public.renewal_stats(date) to service_role;
  end if;
end $$;
