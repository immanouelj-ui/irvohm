# IRV'OHM — Backend Paiement Stripe + Netlify Functions

## Pages locales du Val-d’Oise

Les 183 communes sont recensées dans `communes_95.json`, avec les codes postaux et centres du référentiel officiel dans `geo_95_verified.json`. Les 155 nouvelles pages utilisent les textes dédiés de `city_95_editorial.tsv` ; leurs photographies et les deux remplacements d’images génériques sont documentés dans `city_95_image_sources.json` (auteur, licence, source et empreinte du fichier).

Pour reproduire l’intégration après modification des textes : `python complete_95.py`. Le script conserve les corps des 28 pages déjà présentes. Le contrôle `python check_complete_95.py` vérifie notamment les liens, les données structurées, les photographies et la préservation des autres contenus ; il nécessite Pillow et lxml. Le téléchargement des photographies peut être reproduit avec `python fetch_95_assets.py` (Pillow et lxml), en utilisant son cache local ignoré par Git.

## Navigation et pieds de page

Les six pages principales partagent une navigation complète sur ordinateur et un menu mobile natif sans dépendance JavaScript. Le pied de page est produit depuis `components/footer.html` au déploiement Vercel et mis en forme par `site-chrome.css`. Les liens communaux sont inscrits dans le HTML et regroupés par territoire. Pour prévisualiser une modification du pied de page en local, exécuter `node sync_footers.cjs`.

Après une génération de pages locales, lancer `node sync_footers.cjs` pour réappliquer le modèle partagé. Contrôles : `python check_site_revision.py`, `python check_complete_92.py` et `python check_complete_95.py`. Le premier vérifie aussi la conservation des liens des anciens pieds de page et du contenu hors navigation des pages locales, ainsi que la logique du formulaire de devis. Les deux contrôles géographiques réservent désormais les modifications éditoriales aux six pages principales.

La révision retire les chiffres et témoignages non documentés, les promesses de délai contradictoires et les garanties uniformes non justifiées. L’éligibilité aux aides et les conditions de garantie sont à confirmer pour chaque projet. Sources de référence : [ADVENIR](https://advenir.mobi/beneficier-dadvenir/) et [droit à la prise](https://www.energie-info.fr/fiche_pratique/je-fais-installer-une-borne-de-rechargement-pour-un-vehicule-electrique/).

## Design et animations

`site-design.css` met en forme l’accueil, Particuliers et Entreprises. `site-motion.js` anime ces trois pages avec GSAP 3.12.5, hébergé dans `vendor/`. Sans JavaScript, sans GSAP ou avec « réduire les animations », tout le contenu reste visible.

Le formulaire de demande est l’action principale. Il est présent en entier sur l’accueil, sur `/devis.html` et sur les pages locales : `devis-funnel.js` (questions et envoi), `devis-funnel.css` et `components/devis-card.html` (première question, aussi utile sans JavaScript). `/devis.html?projet=domicile`, `copropriete` ou `entreprise` l’ouvre avec ce choix déjà fait ; `<a href="#mon-projet" data-projet="…">` fait de même dans une page qui le contient. Si `components/devis-card.html` change, reporter le changement dans `index.html` et `devis.html`.

Au déploiement, `sync_footers.cjs` assemble les pages locales : pied de page, FAQ dans les menus, haut de page de l’accueil (formulaire, câble, preuves), étapes animées (`site-local.js`, sans GSAP) et noms de boutons variés. Leurs fichiers source gardent donc l’ancien haut de page. Pour les voir telles qu’en ligne, copier le dépôt ailleurs et y lancer `node sync_footers.cjs`.

Boutons « câble et vague » (`site-buttons.js`, sans dépendance, chargé par le pied de page partagé ; styles `.branche` dans `site-chrome.css`) : la couleur se répand depuis la souris et une fiche Type 2 se branche à la prise T2S. Le scénario (`scenes`) change à chaque fois, et la fiche n’arrive que là où la place est libre. Sans souris, l’effet se joue quand le bouton arrive à l’écran. Il est coupé avec « réduire les animations ».

Couleurs : bleu nuit `#06324c` pour les fonds sombres, vert pâle `#dff3e6` et `#f4fbf7` pour les fonds clairs. Les pages locales gardent les anciennes valeurs dans leur source ; `sync_footers.cjs` les remplace au déploiement.

## Fiche et avis Google

L’accueil affiche la fiche Google (`#avis`) : bouton qui ouvre la fenêtre d’avis, lien vers la fiche, carte chargée au clic. `site-avis.js` y ajoute la note et les derniers avis fournis par `api/reviews.js`, mis en cache une journée. La clé Google est provisoirement dans `api/reviews.js`, donc publique ; à terme, en créer une nouvelle et la mettre dans la variable Vercel `GOOGLE_PLACES_KEY`. Elle vient d’un projet Google Cloud avec facturation active et « Places API (New) » activée ; en cas de refus, `/api/reviews` donne le code de Google (`reasons`) ; sinon la fiche s’affiche sans note ni avis. Ne pas ajouter `aggregateRating` aux données structurées : Google n’accepte pas les avis affichés par l’entreprise sur elle-même.

## Responsive et utilisation du devis

Les six pages principales utilisent `site-ux.js` et les règles `.ui-main` de `site-chrome.css` : accès direct au contenu au clavier, gestion de fermeture du menu, états accessibles des FAQ, focus visible et prise en compte des animations réduites. Sur mobile, les champs restent à 16 px et les contrôles principaux ont une hauteur minimale de 44 px.

Le formulaire pose une question par écran. Choisir une réponse, ou finir de remplir l’adresse, passe à la suite. L’envoi final demande toujours un clic et l’accord du visiteur. Une erreur d’envoi conserve les réponses. `node test_devis_entreprise.cjs` vérifie les parcours et le contenu envoyé au CRM ; `node test_site_ux.cjs` (avec Playwright) remplit le formulaire dans un navigateur, réseau simulé.

## Structure du projet

```
irv-ohm/
├── netlify.toml                          ← Config Netlify
├── package.json                          ← Dépendances (stripe)
├── netlify/
│   └── functions/
│       ├── create-payment-intent.js      ← Paiement comptant / acompte 40%
│       ├── create-klarna-session.js      ← Paiement Klarna 3× sans frais
│       └── stripe-webhook.js            ← Réception événements Stripe
└── public/
    ├── particulier.html                  ← Page principale avec paiement intégré
    └── confirmation.html                 ← Page après paiement Klarna
```

---

## Étape 1 — Récupérer vos clés Stripe

1. Allez sur **https://dashboard.stripe.com**
2. Activez votre compte (ou mode test pour commencer)
3. Dans **Développeurs → Clés API** :
   - Copiez la **Clé publique** : `pk_live_...` (ou `pk_test_...` pour les tests)
   - Copiez la **Clé secrète** : `sk_live_...` (ou `sk_test_...` pour les tests)

---

## Étape 2 — Activer Klarna sur Stripe

1. Dashboard Stripe → **Paramètres → Moyens de paiement**
2. Cherchez **Klarna** et cliquez **Activer**
3. Klarna nécessite un compte Stripe vérifié (SIRET, RIB, etc.)

---

## Étape 3 — Configurer les variables d'environnement sur Netlify

1. Allez sur **https://app.netlify.com** → votre site → **Site settings → Environment variables**
2. Ajoutez ces 3 variables :

| Variable                  | Valeur                              |
|---------------------------|-------------------------------------|
| `STRIPE_SECRET_KEY`       | `sk_live_...` (votre clé secrète)   |
| `STRIPE_WEBHOOK_SECRET`   | `whsec_...` (voir étape 4)          |
| `SITE_URL`                | `https://votre-site.netlify.app`    |

---

## Étape 4 — Configurer le Webhook Stripe

1. Dashboard Stripe → **Développeurs → Webhooks → Ajouter un endpoint**
2. URL : `https://votre-site.netlify.app/api/stripe-webhook`
3. Événements à écouter :
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `checkout.session.completed`
   - `charge.refunded`
4. Copiez le **Secret de signature** (`whsec_...`) → collez dans `STRIPE_WEBHOOK_SECRET`

---

## Étape 5 — Mettre votre clé publique dans particulier.html

Ouvrez `public/particulier.html` et remplacez :

```js
var STRIPE_PK = 'pk_test_REMPLACEZ_PAR_VOTRE_CLE_PUBLIQUE_STRIPE';
```

par votre vraie clé publique :

```js
var STRIPE_PK = 'pk_live_votre_vraie_cle_ici';
```

---

## Étape 6 — Déployer sur Netlify

### Option A — Via GitHub (recommandé)
1. Créez un repo GitHub et poussez ce dossier
2. Sur Netlify : **Add new site → Import from Git**
3. Sélectionnez votre repo — Netlify détecte automatiquement `netlify.toml`
4. Cliquez **Deploy**

### Option B — Via Netlify CLI
```bash
npm install
npx netlify login
npx netlify deploy --prod
```

---

## Tester en local

```bash
npm install
npx netlify dev
```

Le site tourne sur `http://localhost:8888` avec les Functions actives.

---

## CRM Leads (formulaire de devis)

Le formulaire `devis.html` envoie chaque lead à `/api/leads`, qui l'enregistre dans Supabase et notifie `contact@irvohm.fr` par email. Le CRM interne est accessible sur `/admin.html`, avec des comptes employés individuels (pas un mot de passe partagé).

### Variables d'environnement à ajouter sur Vercel

| Variable                | Valeur                                                    |
|-------------------------|------------------------------------------------------------|
| `SUPABASE_URL`           | `https://xulawpcvjaozyftwsrzk.supabase.co` (projet Supabase dédié "irvohm") |
| `SUPABASE_SERVICE_KEY`   | Clé `service_role` du projet Supabase "irvohm" (Project Settings → API) |
| `ADMIN_PASSWORD`         | Clé d'installation à usage unique, sert uniquement à créer le tout premier compte admin (voir ci-dessous) |
| `ADMIN_SESSION_SECRET`   | Chaîne aléatoire longue (ex : `openssl rand -hex 32`), sert à signer les sessions |

### Premier lancement — créer le compte admin

1. Ajoute les 4 variables ci-dessus sur Vercel, puis redéploie.
2. Va sur `/admin.html` : comme aucun compte n'existe encore, un écran "Créer le compte administrateur" s'affiche.
3. Renseigne la valeur de `ADMIN_PASSWORD` comme "clé d'installation", ton nom, ton email et un mot de passe perso.
4. Une fois le compte admin créé, va dans l'onglet **Employés** pour ajouter les comptes de tes employés (chacun avec son propre email/mot de passe). `ADMIN_PASSWORD` ne sert plus après cette étape — tout le monde se connecte avec son propre compte.

### Fonctionnalités du CRM

- **Leads/clients** : recherche, filtre par statut et par source (formulaire / ajout manuel / import), ajout manuel d'un client
- **Notes** : fil de notes horodatées par client, avec l'auteur de chaque note
- **Documents** : upload de fichiers (3 Mo max) rattachés à un client, stockés dans Supabase Storage (bucket privé, accès via URL signée)
- **Import CSV** : upload d'un fichier CSV existant avec mapping manuel des colonnes vers les champs du CRM
- **Employés** (admin uniquement) : création de comptes, activation/désactivation, changement de rôle
- **Activité** (admin uniquement) : journal de toutes les actions (connexions, statuts modifiés, notes, imports, suppressions...) avec l'employé responsable

Seuls les admins peuvent supprimer un lead, gérer les employés ou consulter le journal d'activité — les employés voient et modifient tous les leads mais ne peuvent pas les supprimer.

### Fichiers concernés

- `api/leads.js` — reçoit le POST du formulaire public, insère le lead, envoie l'email de notification
- `api/admin-auth.js` — setup / login / logout / whoami, choisi via `?action=` (regroupés dans une seule fonction pour rester sous la limite Vercel Hobby de 12 fonctions)
- `api/admin-leads.js` — leads / notes / documents / import, choisi via `?resource=lead|note|document|import`
- `api/admin-users.js` — comptes employés / journal d'activité (admin uniquement), choisi via `?resource=user|activity`
- `admin.html` — interface CRM complète (leads, import, employés, activité)

> Le plan Vercel Hobby limite à 12 fonctions serverless par déploiement (un fichier = une fonction). Si tu ajoutes de nouveaux endpoints, regroupe-les dans un fichier existant via un paramètre `?action=`/`?resource=` plutôt que d'en créer un nouveau, pour ne pas dépasser la limite.

---

## Cartes de test Stripe

| Carte                | Numéro              | Résultat          |
|----------------------|---------------------|-------------------|
| Paiement OK          | 4242 4242 4242 4242 | ✅ Succès         |
| 3D Secure            | 4000 0025 0000 3155 | 🔐 Auth requise   |
| Carte refusée        | 4000 0000 0000 9995 | ❌ Refusée        |

Date d'expiration : n'importe quelle date future | CVC : n'importe quels 3 chiffres

---

## Ce qui se passe lors d'un paiement

### Comptant ou Acompte 40%
1. Client remplit le formulaire → entre sa carte
2. Stripe crée un `PaymentMethod` côté client (la carte ne quitte jamais votre serveur)
3. Votre Netlify Function crée et confirme le `PaymentIntent`
4. Si 3D Secure requis → Stripe gère l'authentification automatiquement
5. Webhook `payment_intent.succeeded` → vous recevez la confirmation

### Klarna 3×
1. Client clique "Payer avec Klarna"
2. Netlify Function crée une Checkout Session Stripe avec Klarna
3. Client est redirigé vers la page Klarna officielle (hébergée par Stripe)
4. Klarna gère l'identification et l'accord de paiement
5. Client revient sur `confirmation.html` après validation
6. Webhook `checkout.session.completed` → confirmation côté serveur

Images : `images-bornes/` contient des images fournies par le client (1344 et 720 px), retravaillées avec Gemini, sans originaux disponibles : les présenter comme des exemples d’installation, pas comme des chantiers précis. Les textes déformés par cet outil et les plaques d’immatriculation lisibles ont été effacés. Ne pas les rattacher à une commune précise : le lieu n’est pas connu. Les pages locales les reçoivent au déploiement, avec un choix qui varie selon la commune (`visuals` dans `sync_footers.cjs`).

Animations : `site-effects.js` et la fin de `site-chrome.css` servent sur toutes les pages (passage d’une page à l’autre, barre de lecture, parties qui s’ouvrent, profondeur des photos, cartes qui suivent la souris, exemples en grand). `site-motion.js` ajoute les animations GSAP des trois pages principales. Tout est coupé avec le réglage « réduire les animations », et rien n’est masqué si un navigateur ne connaît pas un effet.

Menu : `components/header.html` est le seul menu du site. `sync_footers.cjs` le place sur chaque page au déploiement, marque la page en cours et enlève l’ancien menu. Les en-têtes écrits dans les pages sources ne servent plus : modifier seulement ce fichier.
