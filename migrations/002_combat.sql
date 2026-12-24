create table if not exists combat_world (
  owner text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists action_log (
  id text primary key,
  owner text not null,
  kind text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists action_log_owner_created_idx on action_log (owner, created_at desc);
