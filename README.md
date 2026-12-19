# TechSheet

Application web publique pour préparer des fiches produits au format A6 à partir de codes EAN-13.

## Fonctionnalités

- Saisie de plusieurs codes EAN-13 et contrôle de leur clé.
- Recherche automatique du produit à partir de l'EAN.
- Fiche modifiable : désignation, famille, garantie et caractéristiques.
- Affichage des sources utilisées.
- Export de toutes les fiches dans un seul PDF, une page A6 par produit, avec code-barres EAN-13.

## Recherche des produits

- Les fiches dont les données ont été vérifiées par nos soins sont stockées dans `functions/api/product.js` et servies sans consommer une API tierce.
- Pour les autres EAN, l'application interroge Datakick, une base contributive ouverte dont l'API est annoncée sans clé et sans limite de requêtes. Sa couverture reste incomplète ; chaque champ doit être vérifié avant impression.
- Aucune caractéristique technique n'est inventée lorsque le produit n'est pas trouvé.
- L'ancienne API UPCitemdb gratuite a été retirée : sa limite gratuite de 100 requêtes/jour est partagée par adresse IP et n'est pas adaptée, seule, à un site public. Documentation : https://www.upcitemdb.com/wp/docs/main/development/api-rate-limits/

## Ajouter une fiche vérifiée au catalogue

Ajouter une entrée dans `VERIFIED_PRODUCTS` dans `functions/api/product.js` :
- EAN-13 exact
- Désignation et famille
- Jusqu'à six caractéristiques utiles
- Sources directes vers le fabricant et/ou des vendeurs reconnus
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
- `functions/api/product.js` : API de recherche des produits et catalogue vérifié.

Les bibliothèques PDF et code-barres sont chargées depuis cdnjs.
