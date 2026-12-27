-- Lets the backend sync plays in the background (token is encrypted before it's stored)
alter table users add column refresh_token_encrypted text;

-- Every play SongScape has collected from Spotify's recently played list
create table plays (
    user_id integer not null references users(id) on delete cascade,
    played_at timestamptz not null,
    track_id text not null,
    name text not null,
    artist text not null,
    image text,
    duration_ms integer not null,
    primary key (user_id, played_at)
);
