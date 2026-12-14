-- familles.member_read lisait famille_membres, dont la policy owner_manage relit
-- familles : récursion infinie, la lecture de sa famille échouait et l'app
-- affichait l'écran « créer / rejoindre » à un membre.
drop policy if exists "member_read" on familles;
create policy "member_read" on familles for select
  using (id = get_user_famille_id());
