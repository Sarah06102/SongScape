-- One row per Spotify account that has used SongScape
create table users (
    id serial primary key,
    spotify_id text not null unique,
    display_name text,
    created_at timestamptz not null default now()
);

-- A day's top 50 tracks or artists for one time range
create table snapshots (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    kind text not null check (kind in ('tracks', 'artists')),
    time_range text not null check (time_range in ('short_term', 'medium_term', 'long_term')),
    taken_on date not null default current_date,
    unique (user_id, kind, time_range, taken_on)
);

-- Each ranked track or artist in a snapshot (names and images kept so history shows without asking Spotify)
create table snapshot_items (
    snapshot_id integer not null references snapshots(id) on delete cascade,
    rank integer not null,
    spotify_id text not null,
    name text not null,
    artist text,
    image text,
    primary key (snapshot_id, rank)
);
