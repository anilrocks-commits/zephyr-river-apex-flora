-- Per-user watch list. College scores stay in the shared files.
-- program_id matches a catalog id. clippd_team_id is set when the school
-- came from Clippd so a later scrape can resolve the same row.

create table if not exists watchlist_item (
  user_id text not null,
  program_id text not null,
  clippd_team_id text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, program_id)
);

create index if not exists watchlist_item_user_idx on watchlist_item (user_id);

create table if not exists college_request (
  user_id text not null,
  clippd_team_id text not null,
  program_id text not null,
  url text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, clippd_team_id)
);

create index if not exists college_request_user_idx on college_request (user_id);
