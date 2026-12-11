-- Run once in the Crystal Springs CTS Supabase project (SQL Editor).
create table if not exists strata_crystal_attempts (
  id bigserial primary key,
  day date not null,
  name text not null,
  name_key text not null,
  quiz_id int not null,
  watch_at timestamptz,
  started_at timestamptz,
  q_index int not null default 0,
  q_shown_at timestamptz,
  answers jsonb not null default '[]'::jsonb,
  score int,
  total_ms int,
  finished_at timestamptz,
  created_at timestamptz default now(),
  unique (day, name_key)
);
create index if not exists idx_crystal_attempts_day on strata_crystal_attempts(day, score desc, total_ms);
alter table strata_crystal_attempts enable row level security;

-- Migration (run once, after the first version): one attempt per quiz per person,
-- so people can catch up on several episodes in a week.
alter table strata_crystal_attempts drop constraint if exists strata_crystal_attempts_day_name_key_key;
alter table strata_crystal_attempts add constraint crystal_attempts_quiz_name unique (quiz_id, name_key);
