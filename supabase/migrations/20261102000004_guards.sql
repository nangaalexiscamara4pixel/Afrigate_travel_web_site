-- =====================================================================
-- Garde-fous complémentaires à la RLS (restrictions par colonne)
-- =====================================================================

-- Un candidat peut seulement marquer comme lus les messages de l'agence :
-- il ne peut ni modifier le texte, ni toucher à ses propres messages.
create or replace function public.guard_message_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.body is distinct from old.body
       or new.sender_id is distinct from old.sender_id
       or new.dossier_id is distinct from old.dossier_id
       or new.created_at is distinct from old.created_at
       or old.sender_id = auth.uid() then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;
create trigger messages_guard before update on public.messages
  for each row execute function public.guard_message_update();

-- Une notification ne peut être modifiée par son destinataire que pour la marquer lue
create or replace function public.guard_notification_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.user_id is distinct from old.user_id
       or new.title is distinct from old.title
       or new.body is distinct from old.body
       or new.link is distinct from old.link
       or new.type is distinct from old.type then
      raise exception 'Modification non autorisée';
    end if;
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();
