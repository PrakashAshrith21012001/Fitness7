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
