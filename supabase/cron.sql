-- =====================================================================
-- FACULTATIF — les rappels sont déjà envoyés chaque matin par le cron Vercel (vercel.json).
-- Ce script ne sert que si vous voulez un passage toutes les heures via pg_cron.
-- Rappels de rendez-vous : appel horaire de /api/cron/reminders par pg_cron
-- À exécuter UNE FOIS dans le SQL Editor, APRÈS le déploiement du site,
-- en remplaçant les deux valeurs entre chevrons :
--   <URL_DU_SITE>   ex. https://afrigate-travel.vercel.app
--   <CRON_SECRET>   la même valeur que la variable CRON_SECRET sur Vercel
-- Pré-requis : Database > Extensions > activer « pg_cron » et « pg_net ».
-- =====================================================================

select cron.schedule(
  'rappels-rendez-vous',
  '5 * * * *',              -- toutes les heures, à la 5e minute
  $$
  select net.http_get(
    url := '<URL_DU_SITE>/api/cron/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
  );
  $$
);

-- Pour supprimer la tâche : select cron.unschedule('rappels-rendez-vous');
