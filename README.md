# TechSheet

Application web publique pour préparer des fiches produits au format A6 à partir de codes EAN-13.

## Fonctionnalités

- Saisie de plusieurs codes EAN-13 et contrôle de leur clé.
- Priorité au catalogue E.Leclerc pour la recherche des produits.
- Fiches locales vérifiées pour les EAN déjà connus : elles évitent une nouvelle requête externe.
- Base ouverte secondaire en secours lorsque le produit n'est pas disponible sur E.Leclerc.
- Fiche modifiable : désignation, famille, garantie et caractéristiques.
- Affichage des sources utilisées.
- Export de toutes les fiches dans un seul PDF, une page A6 par produit, avec code-barres EAN-13.

## Recherche E.Leclerc (source prioritaire)

TechSheet utilise l'endpoint E.Leclerc Product de Piloterr, qui accepte directement un EAN et renvoie les données de la fiche produit E.Leclerc :
https://docs.piloterr.com/eleclerc-product

L'endpoint requiert une clé API Piloterr et consomme des crédits par recherche réussie. La documentation Piloterr affiche une formule d'essai à quota ponctuel et des offres avec quotas d'abonnement ; il ne s'agit pas d'une API gratuite illimitée. Les quotas sont gérés par période de facturation et des packs de crédits ponctuels sont proposés. Vérifier les conditions et le tarif en vigueur avant de souscrire :
https://docs.piloterr.com/billing/plans-and-pricing

### Configuration de la clé API

1. Créer un compte Piloterr et récupérer une clé API depuis le tableau de bord.
2. Dans Cloudflare, ouvrir Workers & Pages puis le projet `techsheet`.
3. Ouvrir Settings > Variables and Secrets.
4. Ajouter une variable secrète nommée `PILOTERR_API_KEY` et coller la clé.
5. Enregistrer, puis relancer un déploiement du projet.

Ne jamais placer la clé API dans `app.js`, `index.html` ou un dépôt GitHub public. La clé est lue uniquement par la fonction serveur Cloudflare.

Sans cette clé, TechSheet continue à répondre pour les produits déjà présents dans son catalogue local vérifié. Pour les autres EAN, la recherche E.Leclerc automatisée n'est pas active et l'application essaiera la base ouverte secondaire.

## Catalogue local

Les données EAN vérifiées sont stockées dans `functions/api/product.js`. Elles servent de cache de secours et évitent de facturer une recherche externe pour les produits déjà enregistrés. À ce stade, le catalogue local n'est pas encore une base partagée persistante : une base D1 ou Supabase sera nécessaire pour accumuler automatiquement les nouvelles fiches.

## Ajouter une fiche vérifiée

Ajouter l'EAN et les caractéristiques dans `VERIFIED_PRODUCTS` dans `functions/api/product.js` :
- EAN-13 exact
- Désignation et marque
- Famille
- Jusqu'à six caractéristiques utiles
- Sources directes : E.Leclerc en premier, puis le fabricant si nécessaire
- Garantie uniquement si elle est étayée par une source

## Mise en ligne Cloudflare Pages

Le dépôt est relié à Cloudflare Pages sur la branche `main`. Les commits publiés sur cette branche déclenchent un déploiement automatique.

Paramètres :
- Framework preset : None
- Build command : `exit 0`
- Build output directory : `.`

## Fichiers

- `index.html` : structure de la page.
- `styles.css` : présentation responsive.
- `app.js` : saisie EAN, recherche et génération PDF.
- `functions/api/product.js` : recherche E.Leclerc prioritaire, fallback base ouverte et catalogue local.
