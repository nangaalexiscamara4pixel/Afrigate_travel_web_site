-- =====================================================================
-- AFRIGATE TRAVEL — données d'exemple
-- Tout contenu marqué [À COMPLÉTER] est un texte provisoire, à remplacer
-- depuis l'espace admin. AUCUNE information officielle n'est inventée ici.
-- Exécution : Supabase > SQL Editor (après les migrations), ou `supabase db reset`.
-- Rejouable : les pays existants (même slug) ne sont pas dupliqués.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Les 9 pays (couleurs d'accent issues des drapeaux, coordonnées des capitales
-- pour les arcs du globe 3D)
-- ---------------------------------------------------------------------
insert into public.countries
  (slug, iso_code, name, tagline, intro, accent_color, accent_color_alt, latitude, longitude, sort_order, seo_title, seo_description)
values
  ('france',     'FR', '{"fr":"France"}',      '{"fr":"[À COMPLÉTER] Accroche pour la France"}',      '{"fr":"<p>[À COMPLÉTER] Présentation des études en France.</p>"}',      '#0055A4', '#EF4135', 48.8566,   2.3522, 1, '{"fr":"Étudier en France"}',      '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en France avec AFRIGATE TRAVEL."}'),
  ('belgique',   'BE', '{"fr":"Belgique"}',    '{"fr":"[À COMPLÉTER] Accroche pour la Belgique"}',    '{"fr":"<p>[À COMPLÉTER] Présentation des études en Belgique.</p>"}',    '#FDDA24', '#EF3340', 50.8503,   4.3517, 2, '{"fr":"Étudier en Belgique"}',    '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Belgique avec AFRIGATE TRAVEL."}'),
  ('luxembourg', 'LU', '{"fr":"Luxembourg"}',  '{"fr":"[À COMPLÉTER] Accroche pour le Luxembourg"}',  '{"fr":"<p>[À COMPLÉTER] Présentation des études au Luxembourg.</p>"}',  '#00A1DE', '#EF3340', 49.6116,   6.1319, 3, '{"fr":"Étudier au Luxembourg"}',  '{"fr":"[À COMPLÉTER] Admission et visa pour étudier au Luxembourg avec AFRIGATE TRAVEL."}'),
  ('roumanie',   'RO', '{"fr":"Roumanie"}',    '{"fr":"[À COMPLÉTER] Accroche pour la Roumanie"}',    '{"fr":"<p>[À COMPLÉTER] Présentation des études en Roumanie.</p>"}',    '#002B7F', '#FCD116', 44.4268,  26.1025, 4, '{"fr":"Étudier en Roumanie"}',    '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Roumanie avec AFRIGATE TRAVEL."}'),
  ('pologne',    'PL', '{"fr":"Pologne"}',     '{"fr":"[À COMPLÉTER] Accroche pour la Pologne"}',     '{"fr":"<p>[À COMPLÉTER] Présentation des études en Pologne.</p>"}',     '#DC143C', null,      52.2297,  21.0122, 5, '{"fr":"Étudier en Pologne"}',     '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Pologne avec AFRIGATE TRAVEL."}'),
  ('hongrie',    'HU', '{"fr":"Hongrie"}',     '{"fr":"[À COMPLÉTER] Accroche pour la Hongrie"}',     '{"fr":"<p>[À COMPLÉTER] Présentation des études en Hongrie.</p>"}',     '#477050', '#CE2939', 47.4979,  19.0402, 6, '{"fr":"Étudier en Hongrie"}',     '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Hongrie avec AFRIGATE TRAVEL."}'),
  ('russie',     'RU', '{"fr":"Russie"}',      '{"fr":"[À COMPLÉTER] Accroche pour la Russie"}',      '{"fr":"<p>[À COMPLÉTER] Présentation des études en Russie.</p>"}',      '#0039A6', '#D52B1E', 55.7558,  37.6173, 7, '{"fr":"Étudier en Russie"}',      '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Russie avec AFRIGATE TRAVEL."}'),
  ('bielorussie','BY', '{"fr":"Biélorussie"}', '{"fr":"[À COMPLÉTER] Accroche pour la Biélorussie"}', '{"fr":"<p>[À COMPLÉTER] Présentation des études en Biélorussie.</p>"}', '#C8313E', '#4AA657', 53.9006,  27.5590, 8, '{"fr":"Étudier en Biélorussie"}', '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Biélorussie avec AFRIGATE TRAVEL."}'),
  ('chine',      'CN', '{"fr":"Chine"}',       '{"fr":"[À COMPLÉTER] Accroche pour la Chine"}',       '{"fr":"<p>[À COMPLÉTER] Présentation des études en Chine.</p>"}',       '#DE2910', '#FFDE00', 39.9042, 116.4074, 9, '{"fr":"Étudier en Chine"}',       '{"fr":"[À COMPLÉTER] Admission et visa pour étudier en Chine avec AFRIGATE TRAVEL."}')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Contenu d'exemple de chaque pays (uniquement pour les pays sans contenu).
-- Le nombre d'étapes, de sections et de documents est librement modifiable
-- ensuite, pays par pays, depuis l'admin.
-- ---------------------------------------------------------------------
do $$
declare
  c record;
  n text;
  en_n text;  -- « en France », « au Luxembourg »
begin
  for c in
    select * from public.countries co
    where not exists (select 1 from public.country_sections s where s.country_id = co.id)
  loop
    n := c.name ->> 'fr';
    en_n := case when c.slug = 'luxembourg' then 'au ' || n else 'en ' || n end;

    -- Sections de la page pays
    insert into public.country_sections (country_id, kind, title, body, sort_order) values
      (c.id, 'why',      jsonb_build_object('fr', 'Pourquoi étudier ' || en_n || ' ?'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Atouts du pays pour les étudiants.</p>'), 1),
      -- les sections admission / visa / documents affichent automatiquement les étapes et pièces du pays
      (c.id, 'admission', jsonb_build_object('fr', 'Procédure d''admission'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Présentation de la procédure d''admission.</p>'), 2),
      (c.id, 'visa',     jsonb_build_object('fr', 'Procédure de visa'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Présentation de la procédure de visa.</p>'), 3),
      (c.id, 'documents', jsonb_build_object('fr', 'Documents requis'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Précisions générales sur les documents (traductions, légalisations…).</p>'), 4),
      (c.id, 'timeline', jsonb_build_object('fr', 'Calendrier et délais'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Périodes de candidature, rentrées, délais de traitement.</p>'), 5),
      (c.id, 'costs',    jsonb_build_object('fr', 'Coûts estimés'),
                         jsonb_build_object('fr', '<p>[À COMPLÉTER] Frais de scolarité, logement, vie courante, frais de visa.</p>'), 6);

    -- Procédure d'admission
    insert into public.procedure_steps (country_id, procedure, title, description, duration_label, sort_order) values
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 1"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 1),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 2"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 2),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Étape d''admission 3"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 3);

    -- Procédure de visa
    insert into public.procedure_steps (country_id, procedure, title, description, duration_label, sort_order) values
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 1"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 1),
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 2"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 2),
      (c.id, 'visa', '{"fr":"[À COMPLÉTER] Étape de visa 3"}', '{"fr":"<p>[À COMPLÉTER] Description de l''étape.</p>"}', '{"fr":"[À COMPLÉTER] Durée"}', 3);

    -- Documents requis (exemples génériques à ajuster)
    insert into public.required_documents (country_id, procedure, name, description, sort_order) values
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Document 1"}', '{"fr":"[À COMPLÉTER] Précisions (format, traduction, légalisation…)"}', 1),
      (c.id, 'admission', '{"fr":"[À COMPLÉTER] Document 2"}', '{"fr":"[À COMPLÉTER] Précisions"}', 2),
      (c.id, 'visa',      '{"fr":"[À COMPLÉTER] Document 3"}', '{"fr":"[À COMPLÉTER] Précisions"}', 3);

    -- FAQ du pays
    insert into public.country_faqs (country_id, question, answer, sort_order) values
      (c.id, jsonb_build_object('fr', '[À COMPLÉTER] Question fréquente sur les études ' || en_n || ' ?'), '{"fr":"<p>[À COMPLÉTER] Réponse.</p>"}', 1),
      (c.id, jsonb_build_object('fr', '[À COMPLÉTER] Deuxième question sur les études ' || en_n || ' ?'), '{"fr":"<p>[À COMPLÉTER] Réponse.</p>"}', 2);

    -- Étapes du suivi de dossier (espace client), modifiables par pays
    insert into public.dossier_stage_templates (country_id, label, is_decision, sort_order) values
      (c.id, '{"fr":"Contrat signé"}',              false, 1),
      (c.id, '{"fr":"Dossier en préparation"}',     false, 2),
      (c.id, '{"fr":"Candidature envoyée"}',        false, 3),
      (c.id, '{"fr":"En attente de réponse"}',      false, 4),
      (c.id, '{"fr":"Décision d''admission"}',      true,  5),
      (c.id, '{"fr":"Demande de visa"}',            false, 6),
      (c.id, '{"fr":"Décision de visa"}',           true,  7),
      (c.id, '{"fr":"Départ"}',                     false, 8);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Contenus généraux
-- ---------------------------------------------------------------------
insert into public.site_stats (key, label, value, suffix, sort_order) values
  ('candidates', '{"fr":"Candidats accompagnés"}', 0, '+', 1),
  ('success',    '{"fr":"Taux de réussite"}',      0, '%', 2),
  ('countries',  '{"fr":"Pays de destination"}',   9, '',  3)
on conflict (key) do nothing;

insert into public.faqs (question, answer, sort_order)
select * from (values
  ('{"fr":"Comment se déroule l''accompagnement ?"}'::jsonb, '{"fr":"<p>L''accompagnement se fait en fonction des besoins de chaque candidat.</p><p>Avant la signature d''un contrat, le candidat a un entretien avec un membre de l''équipe Afrigate Travel afin d''analyser son profil. Il a tout le temps de poser ses questions sur la procédure avant de se décider et de signer un contrat avec l''agence.</p>"}'::jsonb, 1),
  ('{"fr":"Quels sont vos tarifs ?"}'::jsonb, '{"fr":"<p>Les frais varient selon le pays de destination. Ils sont disponibles sur la page de chaque pays : vous y trouverez le détail des coûts (frais d''accompagnement, scolarité, logement, vie courante, visa…).</p>"}'::jsonb, 2),
  ('{"fr":"Combien de temps dure la procédure ?"}'::jsonb, '{"fr":"<p>Une procédure dure en général <strong>4 à 5 mois</strong>, voire plus.</p><p>Sa durée dépend surtout de votre disponibilité et de votre niveau de préparation sur tous les plans : documentation, financement, etc.</p>"}'::jsonb, 3)
) v(question, answer, sort_order)
where not exists (select 1 from public.faqs);

insert into public.testimonials (author_name, author_detail, quote, is_published, sort_order)
select * from (values
  ('[À COMPLÉTER] Prénom N.', '{"fr":"[À COMPLÉTER] Étudiant·e en …"}'::jsonb, '{"fr":"[À COMPLÉTER] Témoignage d''exemple — à remplacer par un vrai témoignage."}'::jsonb, true, 1),
  ('[À COMPLÉTER] Prénom N.', '{"fr":"[À COMPLÉTER] Étudiant·e en …"}'::jsonb, '{"fr":"[À COMPLÉTER] Témoignage d''exemple — à remplacer par un vrai témoignage."}'::jsonb, true, 2)
) v(author_name, author_detail, quote, is_published, sort_order)
where not exists (select 1 from public.testimonials);

insert into public.site_settings (key, value, is_public) values
  ('agency',       '{"name":"AFRIGATE TRAVEL","slogan":"Votre voyage, notre mission","city":"Conakry","country":"Guinée"}', true),
  ('contact',      '{"phone":"+40 757 256 574","whatsapp":"40757256574","phone2":"+224 610 32 44 03","whatsapp2":"224610324403","email":"[À COMPLÉTER]","address":"Notre partenaire YL Group Consulting Voyage, à la T8 (Conakry, Guinée)"}', true),
  ('social',       '{"facebook":"","instagram":"","tiktok":"","linkedin":""}', true),
  ('booking',      '{"timezone":"Africa/Conakry","min_notice_hours":24,"max_days_ahead":30,"video_provider":"jitsi"}', false)
on conflict (key) do nothing;

-- Disponibilités d'exemple : du lundi au vendredi, 9 h – 17 h (heure de Conakry), créneaux de 30 min
insert into public.availability_rules (weekday, start_time, end_time, slot_minutes)
select d, '09:00', '17:00', 30 from generate_series(1, 5) d
where not exists (select 1 from public.availability_rules);
