# AFRIGATE TRAVEL — site web

Site de l'agence AFRIGATE TRAVEL : vitrine (globe 3D, 9 pays de destination), questions des candidats, prise de rendez-vous, espace client sécurisé et back-office complet.

**Stack** : Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · GSAP ScrollTrigger · Lenis · React Three Fiber · Supabase (PostgreSQL, Auth, Storage, RLS) · Resend · Zod + React Hook Form · next-intl.

---

## 1. Démarrer en local

Prérequis : Node.js 22.18 ou plus récent.

```bash
npm install
cp .env.example .env.local     # puis renseigner les clés (voir § 2)
npm run dev                     # http://localhost:3000
```

Sans clés Supabase, le site public fonctionne avec des **données de démonstration** (9 pays, contenus « [À COMPLÉTER] »). Les formulaires, l'espace client et l'admin nécessitent Supabase.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` puis `npm start` | Version de production en local |
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests unitaires (créneaux de RDV, fichiers .ics) |
| `npm run test:db` | Tests de la base : migrations, seed, sécurité RLS (PostgreSQL embarqué, sans Supabase) |
| `npm run brand:assets` | Régénère les logos transparents depuis `brand/` |

---

## 2. Brancher Supabase (base de données, comptes, fichiers)

1. Créer un projet sur [supabase.com](https://supabase.com) (région conseillée : Europe, ex. Francfort).
2. **Project Settings → API** : copier dans `.env.local`
   - `NEXT_PUBLIC_SUPABASE_URL` (Project URL)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clé `anon` / publishable)
   - `SUPABASE_SERVICE_ROLE_KEY` (clé `service_role` / secret — **ne jamais la partager**)
3. **SQL Editor** : exécuter dans l'ordre le contenu de
   1. `supabase/migrations/20261102000001_schema.sql`
   2. `supabase/migrations/20261102000002_rls.sql`
   3. `supabase/migrations/20261102000003_storage.sql`
   4. `supabase/migrations/20261102000004_guards.sql`
   5. `supabase/seed.sql` (9 pays + contenus d'exemple)
4. **Authentication → URL Configuration** : `Site URL` = l'adresse du site (ex. `https://afrigate-travel.vercel.app`).
5. **Authentication → Providers → Email** : désactiver « Allow new users to sign up » (pas d'inscription publique : c'est l'agence qui crée les comptes).
6. Créer **votre compte super-admin** :
   - *Authentication → Users → Add user → Create new user* (votre e-mail + un mot de passe, cocher « Auto confirm »),
   - puis dans le SQL Editor :
     ```sql
     update public.profiles set role = 'super_admin', full_name = 'Votre nom' where email = 'votre@email.com';
     ```
   - Connexion : `/connexion` → vous arrivez sur `/admin`.

## 3. E-mails (Resend)

1. Créer un compte sur [resend.com](https://resend.com), ajouter et vérifier votre nom de domaine.
2. Renseigner `RESEND_API_KEY`, `EMAIL_FROM` (ex. `AFRIGATE TRAVEL <contact@votre-domaine.com>`) et `ADMIN_NOTIFICATION_EMAIL` (adresse qui reçoit les nouvelles questions, RDV, documents…).

Sans clé Resend, les e-mails ne sont pas envoyés (ils sont seulement signalés dans la console) — le reste fonctionne.

E-mails envoyés automatiquement : accusé de réception de question, réponse à une question, confirmation / report / annulation / rappel de RDV (avec fichier `.ics`), invitation à l'espace client, mot de passe oublié, changement de statut d'étape, validation ou correction d'un document, dépôt d'un fichier (dont lettre d'admission), nouveau message.

## 4. Déployer sur Vercel

1. Mettre le projet sur GitHub, puis **Vercel → Add New → Project** et importer le dépôt.
2. **Settings → Environment Variables** : ajouter toutes les variables de `.env.example` (avec `NEXT_PUBLIC_SITE_URL` = l'URL finale, ex. `https://www.afrigate-travel.com`).
3. Déployer. Ajouter ensuite votre nom de domaine dans *Settings → Domains*.
4. **Rappels de rendez-vous** : déjà actifs. `vercel.json` programme un passage chaque matin à 8 h (heure de Conakry) qui envoie un rappel pour les rendez-vous du lendemain. Il suffit que `CRON_SECRET` soit défini sur Vercel. (Alternative horaire : `supabase/cron.sql` avec pg_cron.)
5. (Optionnel) Anti-robot **Cloudflare Turnstile** : renseigner `NEXT_PUBLIC_TURNSTILE_SITE_KEY` et `TURNSTILE_SECRET_KEY`. Sans ces clés, la protection repose sur le champ piège (honeypot) et la limitation de fréquence.

---

## 5. Gérer les contenus (sans code)

Tout se fait dans **`/admin`** :

| Besoin | Où |
| --- | --- |
| Modifier le texte d'un pays, ses couleurs, ses images | *Pays & contenus → Modifier → Informations générales* |
| Ajouter / supprimer / réordonner des sections de la page pays | *Pays & contenus → Modifier → Sections de la page* (flèches ↑ ↓) |
| Étapes d'admission et de visa | *… → Étapes de procédure* (procédure « Admission » ou « Visa ») |
| Liste des documents requis | *… → Documents requis* (« Pièce à téléverser » = demandée dans l'espace client) |
| FAQ d'un pays | *… → FAQ du pays* |
| Étapes du suivi de dossier d'un pays | *… → Étapes du suivi de dossier* |
| Activer / désactiver un pays, changer l'ordre | *Pays & contenus* (bouton Actif/Désactivé, flèches) |
| Témoignages, FAQ générale, chiffres clés | menus correspondants |
| Coordonnées, réseaux sociaux | *Réglages* (super-admin) |

Les modifications apparaissent sur le site en quelques secondes. Chaque pays est **totalement indépendant** : nombre d'étapes, sections et documents librement variables.

> Les sections de type **Admission**, **Visa** et **Documents** affichent automatiquement, sous leur texte, la liste des étapes / documents correspondants.

### Ajouter un nouveau pays

1. *Pays & contenus → Ajouter un pays* : nom, identifiant d'URL (ex. `canada` → `/pays/canada`), code ISO à 2 lettres (pour le drapeau), couleurs, coordonnées de la capitale (arc du globe 3D).
2. Ajouter ses sections, étapes, documents, FAQ et étapes de suivi.
3. Cocher « Pays visible sur le site ».

> Les drapeaux sont dessinés dans `src/components/flag.tsx` : pour un pays hors des 9 actuels, ajouter son dessin (quelques lignes) — sinon un rectangle gris s'affiche.

## 6. Suivi des candidats

1. *Candidats & dossiers → Nouveau candidat* : le compte est créé et le candidat reçoit un e-mail pour choisir son mot de passe. Les étapes et documents du pays sont ajoutés automatiquement au dossier.
2. Dans la fiche du dossier : changer le statut des étapes (le candidat est prévenu), valider ou faire corriger les documents, déposer des fichiers (contrat, attestations, **lettre d'admission ou de rejet**), échanger par messagerie, ajouter des notes internes (jamais visibles du candidat).
3. Le candidat se connecte sur `/connexion` → `/espace-client` : timeline animée, barre de progression, dépôt de pièces (PDF, JPG, PNG, 10 Mo max), téléchargements, messagerie, notifications.

**Rôles** : *super-admin* (tout, dont équipe et réglages) et *conseiller* (tout sauf équipe et réglages). Inviter un collaborateur : *Équipe*.

## 7. Questions et rendez-vous

- Les questions arrivent dans *Questions* (filtres par statut et pays). Réponse par **e-mail** (envoyée et historisée) ou par **WhatsApp** (le message pré-rempli s'ouvre dans WhatsApp, la question passe en « répondue »).
- **API WhatsApp Business** (envoi direct, plus tard) : renseigner `WHATSAPP_CLOUD_API_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` → un bouton « Envoyer directement » apparaît. Code : `src/lib/whatsapp.ts`.
- *Disponibilités* : plages hebdomadaires, durée des créneaux, jours ou plages bloqués, délai minimum. Les candidats voient les créneaux dans leur propre fuseau horaire. Une double réservation est impossible (contrainte en base).
- *Rendez-vous* : confirmer, reporter (le candidat reçoit l'invitation mise à jour), annuler, créer un lien visio Jitsi.

---

## 8. Sécurité et RGPD

- **Row Level Security** sur toutes les tables : un candidat ne voit que son dossier, ses fichiers et ses messages ; les notes internes sont réservées à l'équipe ; des garde-fous empêchent un candidat de valider ses propres pièces ou de modifier les messages (`npm run test:db` vérifie 20 scénarios).
- Fichiers dans des **buckets privés**, servis uniquement par **URL signées** (60 à 120 s). Types (PDF/JPG/PNG) et tailles limités côté navigateur, serveur et stockage.
- Formulaires : validation Zod, champ piège, limitation de fréquence (adresse IP hachée, jamais stockée en clair), Turnstile optionnel, consentement explicite horodaté.
- Suppression des données : bouton dans l'espace client (demande) ; suppression définitive d'un dossier, de ses fichiers et du compte par le super-admin ; suppression d'une question depuis l'admin.
- Pages `/confidentialite` et `/mentions-legales` : **modèles à compléter et à faire valider juridiquement**.
- Clés uniquement en variables d'environnement (`.env.example`).

## 9. Performance, SEO, accessibilité

- Globe 3D chargé **après** l'affichage du titre, uniquement sur ordinateur avec carte graphique et mémoire suffisantes ; ailleurs (mobile, appareil modeste, économie de données, `prefers-reduced-motion`) : globe statique en CSS (texture de 47 Ko). Rendu 3D mis en pause hors écran.
- Animations désactivées si l'utilisateur demande moins de mouvement ; défilement fluide inactif dans ce cas.
- Images via `next/image` (AVIF/WebP), polices auto-hébergées.
- SEO : métadonnées par page et par pays, `sitemap.xml`, `robots.txt`, image Open Graph, données structurées (TravelAgency, FAQPage, BreadcrumbList).
- Accessibilité : lien d'évitement, navigation clavier, libellés ARIA, contrastes AA (accent pays assombri automatiquement si besoin), textes alternatifs.

## 10. Ajouter l'anglais

1. `src/i18n/routing.ts` : `locales: ["fr", "en"]`.
2. Compléter `messages/en.json` (même structure que `messages/fr.json`).
3. Les contenus en base sont déjà prévus en `{ "fr": …, "en": … }` : ajouter la saisie de l'anglais dans les formulaires de l'admin (`src/config/admin-entities.ts`).

> L'espace client et l'admin sont pour l'instant rédigés directement en français.

## 11. Structure du code

| Dossier | Contenu |
| --- | --- |
| `src/app/[locale]/(site)` | Pages publiques (accueil, pays, à propos, contact, rendez-vous, RGPD) |
| `src/app/[locale]/admin` | Back-office |
| `src/app/[locale]/espace-client` | Espace candidat |
| `src/app/[locale]/(auth)` | Connexion, mot de passe |
| `src/app/actions` | Server Actions (formulaires, admin, espace client) |
| `src/app/api/cron/reminders` | Rappels de RDV |
| `src/components/home/globe` | Globe 3D (shaders jour/nuit, nuages, atmosphère, arcs) |
| `src/lib/booking` | Calcul des créneaux, fichiers .ics, e-mails de RDV |
| `src/lib/content` | Lecture des contenus publics (avec données de démo) |
| `supabase/` | Migrations SQL, seed, tâche planifiée |
| `tests/` | Tests unitaires et tests de sécurité de la base |
| `brand/`, `scripts/` | Logos d'origine et scripts de génération (logos, image de partage, textures) |

Crédits : textures de la Terre © NASA (Blue Marble, Black Marble — domaine public) ; police Clash Display (Fontshare, licence ITF Free Font) ; Inter (SIL OFL).
