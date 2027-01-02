-- A private code each user can share so a friend can compare tastes with them
alter table users add column match_code text unique;
