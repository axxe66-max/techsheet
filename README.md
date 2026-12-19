# TechSheet

Application web publique pour préparer des fiches produits au format A6 à partir de codes EAN-13.

## Fonctionnalités du prototype

- Saisie de plusieurs codes EAN-13.
- Contrôle du format et de la clé de contrôle EAN-13.
- Fiche éditable par produit : désignation, famille, garantie et caractéristiques.
- Export de toutes les fiches dans un seul PDF, avec une page A6 par produit et un code-barres EAN-13.

> Dans cette première version, les caractéristiques doivent être renseignées dans le formulaire. La recherche automatique des données produit, les sources par caractéristique et l'historique partagé ne sont pas encore connectés. Aucun détail produit n'est inventé à partir du seul EAN.

## Mise en ligne gratuite avec Cloudflare Pages

1. Créer ou ouvrir un compte sur https://dash.cloudflare.com/.
2. Ouvrir Workers & Pages puis choisir Create application et Pages.
3. Choisir Connect to Git et autoriser l'accès au dépôt axxe66-max/techsheet.
4. Sélectionner le dépôt et la branche main.
5. Paramètres de build :
   - Framework preset : None
   - Build command : laisser vide
   - Build output directory : / (racine du dépôt)
6. Cliquer sur Save and Deploy.

Cloudflare fournira une adresse publique en pages.dev. À chaque mise à jour poussée sur main, le site sera redéployé.

## Fichiers

- index.html : structure de la page.
- styles.css : présentation responsive.
- app.js : validation EAN, formulaires produits et génération PDF.

## Dépendances

Le prototype charge jsPDF et JsBarcode depuis cdnjs, ainsi que les polices depuis Google Fonts. Une connexion Internet est donc nécessaire pour le chargement de ces ressources.


## Recherche automatique par EAN

- Route Cloudflare Pages Function : `/api/product?ean=...` (fichier `functions/api/product.js`).
- Un premier enregistrement de démonstration vérifié est disponible pour l'EAN `0195951411163`, avec sources E.Leclerc et Auchan.
- Les autres EAN passent par l'API Explorer d'UPCitemdb. Son offre gratuite annonce 100 requêtes combinées par jour ; les résultats peuvent être incomplets et doivent être vérifiés avant impression.
- La fiche reste modifiable manuellement. Les codes EAN saisis ne sont pas conservés dans une base de données partagée dans cette version.
