-- Le client n'envoie pas user_id : la base le remplit avec l'utilisateur connecté.
alter table enseignes alter column user_id set default auth.uid();
alter table cartes_cadeaux alter column user_id set default auth.uid();
alter table codes_promo alter column user_id set default auth.uid();
alter table utilisations alter column user_id set default auth.uid();
alter table famille_membres alter column user_id set default auth.uid();
alter table familles alter column created_by set default auth.uid();
