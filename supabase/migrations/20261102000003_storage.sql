-- =====================================================================
-- Stockage des fichiers
--   client-documents : pièces des candidats   (privé, chemin = <dossier_id>/<fichier>)
--   agency-files     : fichiers de l'agence    (privé, chemin = <dossier_id>/<fichier>)
--   public-media     : images du site (pays, témoignages) — public
-- Les fichiers privés ne sont servis que par URL signées à durée limitée.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('client-documents', 'client-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('agency-files',     'agency-files',     false, 20971520, array['application/pdf', 'image/jpeg', 'image/png']),
  ('public-media',     'public-media',     true,  5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do nothing;

-- Le premier dossier du chemin est l'identifiant du dossier candidat
create or replace function public.storage_dossier_id(object_name text)
returns uuid language sql immutable as $$
  select case
    when split_part(object_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(object_name, '/', 1)::uuid
  end
$$;

-- Pièces du candidat
create policy "client-documents : lecture" on storage.objects
  for select using (
    bucket_id = 'client-documents'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "client-documents : dépôt" on storage.objects
  for insert with check (
    bucket_id = 'client-documents'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "client-documents : suppression équipe" on storage.objects
  for delete using (bucket_id = 'client-documents' and public.is_staff());

-- Fichiers de l'agence : dépôt par l'équipe, lecture par le candidat concerné
create policy "agency-files : lecture" on storage.objects
  for select using (
    bucket_id = 'agency-files'
    and (public.is_staff() or public.owns_dossier(public.storage_dossier_id(name)))
  );
create policy "agency-files : écriture équipe" on storage.objects
  for all using (bucket_id = 'agency-files' and public.is_staff())
  with check (bucket_id = 'agency-files' and public.is_staff());

-- Médias publics : lecture libre (bucket public), écriture équipe
create policy "public-media : écriture équipe" on storage.objects
  for all using (bucket_id = 'public-media' and public.is_staff())
  with check (bucket_id = 'public-media' and public.is_staff());
