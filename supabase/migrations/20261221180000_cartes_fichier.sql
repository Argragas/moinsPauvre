-- Fichier d'origine (PDF importé) d'une carte cadeau, téléchargeable tel quel.
alter table cartes_cadeaux add column if not exists fichier_nom text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cartes-fichiers', 'cartes-fichiers', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Chemin : <carte_id>/original.pdf. L'accès suit celui de la carte (RLS de cartes_cadeaux).
create policy "cartes_fichiers_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'cartes-fichiers'
    and exists (select 1 from public.cartes_cadeaux c where c.id::text = (storage.foldername(name))[1])
  );
create policy "cartes_fichiers_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cartes-fichiers'
    and exists (select 1 from public.cartes_cadeaux c where c.id::text = (storage.foldername(name))[1])
  );
