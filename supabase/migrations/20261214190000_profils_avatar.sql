-- Avatar choisi par chaque utilisateur, visible par les membres de sa famille.
create table if not exists profils (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  avatar text check (char_length(avatar) <= 32),
  updated_at timestamptz not null default now()
);

alter table profils enable row level security;

-- Pas de lecture de profils dans les policies de famille_membres : aucune récursion.
create policy "read_self_or_famille" on profils for select
  using (
    user_id = auth.uid()
    or user_id in (select user_id from famille_membres where famille_id = get_user_famille_id())
  );

create policy "insert_self" on profils for insert
  with check (user_id = auth.uid());

create policy "update_self" on profils for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
