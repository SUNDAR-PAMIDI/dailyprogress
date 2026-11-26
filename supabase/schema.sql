create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, currency text default 'INR', timezone text, created_at timestamptz default now());
create table daily_activity(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, day date not null, notes text, created_at timestamptz default now(), unique(user_id,day));
create table daily_activity_items(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, activity_id uuid not null references daily_activity on delete cascade, category text not null, minutes int not null default 0 check(minutes>=0), details text, learned text, evidence_url text, unique(activity_id,category));
create table xp_transactions(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, event_key text not null, points int not null, created_at timestamptz default now(), unique(user_id,event_key));
create index on daily_activity(user_id,day);
create index on daily_activity_items(activity_id);

do $$ declare t text; begin
 foreach t in array array['daily_activity','daily_activity_items','xp_transactions'] loop
  execute format('alter table %I enable row level security',t);
  execute format('create policy "own rows" on %I for all using (user_id=auth.uid()) with check (user_id=auth.uid())',t);
 end loop; end $$;
alter table profiles enable row level security;
create policy "own profile" on profiles for all using (id=auth.uid()) with check (id=auth.uid());

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();