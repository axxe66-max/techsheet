# TechSheet

Application web publique pour préparer des fiches produits au format A6 à partir de codes EAN-13.

## Fonctionnement

1. Vérifie d'abord le catalogue partagé Cloudflare D1.
2. Si l'EAN n'y figure pas, consulte le catalogue E.Leclerc par EAN via Piloterr.
3. Enregistre automatiquement la fiche trouvée dans D1. Les prochains utilisateurs réutilisent cette fiche sans refaire la recherche.
4. Si E.Leclerc ne donne aucun résultat, consulte Datakick en secours.
5. Les recherches sans résultat sont également mises en cache pendant 24 heures pour éviter de répéter la même requête.
6. La fiche reste modifiable et peut être exportée en PDF A6 avec son code-barres.

## Configurer le catalogue partagé Cloudflare D1

### 1. Créer la base

1. Dans Cloudflare, ouvrir **Storage & databases > D1 SQL Database**.
2. Cliquer sur **Create database**.
3. Nom conseillé : `techsheet-catalog`.
4. Créer la base.

### 2. Créer les tables

1. Ouvrir la base `techsheet-catalog`.
2. Aller dans l'onglet **Console**.
3. Copier-coller tout le contenu du fichier `migrations/0001_catalog.sql` du dépôt GitHub.
4. Exécuter le SQL. Il crée les tables `products` et `lookup_cache`.

### 3. Relier la base au site

1. Ouvrir **Workers & Pages > techsheet**.
2. Aller dans **Settings > Bindings**.
3. Cliquer sur **Add** puis **D1 database**.
4. Variable name : `TECHSHEET_DB` (respecter exactement les majuscules).
5. Database : sélectionner `techsheet-catalog`.
6. Enregistrer et redéployer le projet.

Documentation officielle : https://developers.cloudflare.com/pages/functions/bindings/

### 4. Activer la recherche E.Leclerc

1. Créer un compte Piloterr et obtenir une clé API.
2. Dans **Workers & Pages > techsheet > Settings > Variables and Secrets**, ajouter une variable secrète :
   - Nom : `PILOTERR_API_KEY`
   - Valeur : la clé privée Piloterr.
3. Enregistrer puis redéployer.

La clé n'est utilisée que côté serveur ; elle ne doit jamais être ajoutée aux fichiers publics du site.

À la première recherche d'un EAN inconnu, TechSheet effectue deux étapes Piloterr :
- **E.Leclerc Product** : identifie le produit par EAN, renvoie son titre, sa marque, son image et le lien de la fiche. https://docs.piloterr.com/eleclerc-product
- **Website Crawler** : récupère le HTML de la fiche E.Leclerc (paramètre `return_page_source=true`) afin d'en extraire les caractéristiques techniques. https://docs.piloterr.com/website-crawler

L'endpoint Product seul ne restitue pas toutes les caractéristiques techniques dans son schéma documenté. Le Crawler constitue donc la deuxième étape nécessaire. Chaque appel réussi consomme des crédits Piloterr ; le catalogue D1 évite de répéter ces étapes pour les EAN déjà enregistrés.

## Coûts et limites à connaître

- Les appels Piloterr consomment des crédits selon l'endpoint et l'offre active. Vérifier la tarification du compte avant un traitement en volume : https://docs.piloterr.com/billing/plans-and-pricing
- Cloudflare D1 offre sur le plan Workers Free 5 millions de lignes lues par jour, 100 000 lignes écrites par jour et 5 Go de stockage total. Ce sont des quotas d'usage de la base, distincts d'un plafond de recherches EAN : https://developers.cloudflare.com/d1/platform/pricing/
- Datakick est un secours contributif, avec une couverture incomplète. Les données doivent être vérifiées avant impression.

## Catalogue local de départ

Les EAN de produits vérifiés sont intégrés dans `functions/api/product.js`. Ils restent accessibles même avant la création de D1 ou l'ajout de la clé Piloterr.

## Fichiers

- `index.html` : interface.
- `styles.css` : mise en page responsive.
- `app.js` : saisie, recherche et génération PDF.
- `functions/api/product.js` : recherche E.Leclerc, fallback et cache D1.
- `migrations/0001_catalog.sql` : schéma du catalogue partagé.

## Cloudflare Pages

Paramètres de build :
- Framework preset : None
- Build command : `exit 0`
- Build output directory : `.`

Les nouveaux commits sur `main` déclenchent un déploiement automatique.


## Vérification de D1

Après avoir configuré le binding `TECHSHEET_DB` et déployé le projet, ouvrir :
`https://techsheet.pages.dev/api/health`

La réponse doit indiquer `"ok": true`, `"d1Configured": true` et `"tablesAccessible": true`. Ce point de contrôle ne renvoie aucune donnée produit, seulement l'état des deux tables et leurs compteurs.
