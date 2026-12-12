drop policy "owner" on enseignes;
create policy "public_read" on enseignes for select using (true);
create policy "owner_insert" on enseignes for insert with check (user_id = auth.uid());
create policy "owner_update" on enseignes for update using (user_id = auth.uid());
create policy "owner_delete" on enseignes for delete using (user_id = auth.uid());

drop policy "owner_read" on offres;
create policy "public_read" on offres for select using (true);
