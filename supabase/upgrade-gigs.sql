alter table gigs add column if not exists address text not null default '', add column if not exists type text not null default 'Concerts',
  add column if not exists description text not null default '' check (length(description) <= 1000), add column if not exists poster text not null default '' check (length(poster) < 200000 and (poster = '' or poster like 'data:image/jpeg;%')),
  alter column genre set default '';
