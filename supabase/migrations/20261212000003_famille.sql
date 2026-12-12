-- Nom affiché des membres (pas de table de profils)
alter table famille_membres add column if not exists display_name text;

-- La policy d'origine se référençait elle-même : récursion infinie à chaque lecture
drop policy if exists "member_read" on famille_membres;
create policy "member_read" on famille_membres for select
  using (famille_id = get_user_famille_id());

-- Un membre peut quitter sa famille
create policy "self_delete" on famille_membres for delete
  using (user_id = auth.uid());

-- Les enseignes des codes et cartes partagés sont lisibles par la famille
create policy "family_read" on enseignes for select
  using (
    id in (
      select enseigne_id from cartes_cadeaux
      where visibility = 'family' and famille_id = get_user_famille_id()
      union
      select enseigne_id from codes_promo
      where visibility = 'family' and famille_id = get_user_famille_id()
    )
  );

-- Création et adhésion passent par des fonctions : l'invité ne peut pas lire
-- la table familles avant d'en être membre.
create or replace function create_famille(p_nom text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if get_user_famille_id() is not null then
    raise exception 'Tu fais déjà partie d''une famille';
  end if;
  insert into familles (nom, created_by) values (p_nom, auth.uid()) returning id into v_id;
  insert into famille_membres (famille_id, user_id, role, display_name)
    values (v_id, auth.uid(), 'owner', p_display_name);
  return v_id;
end;
$$;

create or replace function join_famille(p_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if get_user_famille_id() is not null then
    raise exception 'Tu fais déjà partie d''une famille';
  end if;
  select id into v_id from familles where invite_code = upper(trim(p_code));
  if v_id is null then
    raise exception 'Code d''invitation inconnu';
  end if;
  insert into famille_membres (famille_id, user_id, role, display_name)
    values (v_id, auth.uid(), 'member', p_display_name);
  return v_id;
end;
$$;

revoke all on function create_famille(text, text) from public, anon;
revoke all on function join_famille(text, text) from public, anon;
grant execute on function create_famille(text, text) to authenticated;
grant execute on function join_famille(text, text) to authenticated;

-- Le créateur garde l'accès à ses éléments partagés, même s'il quitte la famille
drop policy if exists "personal_owner" on cartes_cadeaux;
create policy "owner" on cartes_cadeaux for all using (user_id = auth.uid());
drop policy if exists "personal_owner" on codes_promo;
create policy "owner" on codes_promo for all using (user_id = auth.uid());
