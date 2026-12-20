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


## Photo, énergie, réparabilité et durabilité sur les fiches A6

Les champs suivants sont facultatifs dans le modèle produit et sont imprimés seulement lorsqu'une valeur source est disponible :

- Photo produit (\`image\`) : le site E.Leclerc est la source prioritaire. La fiche récupère l'image principale depuis les données produit ou les métadonnées de la page. Pour le PDF, \`/api/image\` sert de proxy sécurisé aux domaines d'images E.Leclerc/Filerobot et aux domaines fabricants autorisés.
- Classe énergétique A-G (\`energyClass\`) et consommation (\`energyConsumption\`).
- Indice français de réparabilité sur 10 (\`repairabilityIndex\`).
- Indice français de durabilité sur 10 (\`durabilityIndex\`).
- Classe européenne de réparabilité A-E (\`repairabilityClass\`) pour les catégories dont l'étiquette énergie européenne comporte cette information.
- Disponibilité des pièces détachées (\`sparePartsDuration\`).
- Lien vers l'étiquette énergie (\`energyLabelUrl\`).

Les champs sont également modifiables manuellement dans l'interface lorsqu'une source fiable les fournit, et les liens de provenance restent visibles.

## Règles d'affichage : ne pas appliquer un indice à tous les produits

Les obligations dépendent de la famille et de la réglementation applicable au modèle :

- **Indice français de durabilité /10** : téléviseurs depuis le 8 janvier 2025 et lave-linge depuis le 8 avril 2025. Il remplace l'indice de réparabilité français pour ces familles.
- **Indice français de réparabilité /10** : ordinateurs portables, tondeuses à gazon électriques, lave-vaisselle, aspirateurs et nettoyeurs haute-pression.
- **Smartphones et tablettes** : l'étiquette énergie européenne applicable depuis le 20 juin 2025 comporte une classe européenne de réparabilité A-E. L'ancien affichage français de l'indice de réparabilité des téléphones mobiles a été abrogé en juillet 2025.
- **Classe énergétique** : uniquement les catégories couvertes par l'étiquetage énergétique européen (par exemple téléviseurs/écrans, réfrigérateurs, lave-linge, lave-vaisselle, sèche-linge, smartphones/tablettes et sources lumineuses). Elle ne concerne pas automatiquement tous les produits électriques ou électroniques.

Sources réglementaires à maintenir à jour :
- Ministère de la Transition écologique - indice de réparabilité : https://www.ecologie.gouv.fr/politiques-publiques/indice-reparabilite
- Ministère de la Transition écologique - indice de durabilité : https://www.ecologie.gouv.fr/politiques-publiques/indice-durabilite
- Commission européenne - catégories d'étiquetage énergétique : https://energy-efficient-products.ec.europa.eu/product-list_en
- Commission européenne - classe de réparabilité dans EPREL : https://energy-efficient-products.ec.europa.eu/news/repairability-information-eprel-which-information-can-you-find-2026-12-01_en
- Légifrance - abrogation de l'ancien indice français des smartphones : https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000051849718

Le PDF ne calcule jamais un indice ou une classe réglementaire : il restitue uniquement une donnée fournie par E.Leclerc, le fabricant ou une source officielle identifiée. Une valeur manquante reste absente de la fiche jusqu'à vérification.


## Formats d'impression et corrections avant export

- Le sélecteur de format propose A6 (105 × 148 mm), A5 (148 × 210 mm) et A4 (210 × 297 mm), en portrait.
- Un produit correspond à une page ; plusieurs produits produisent un PDF multipage au format choisi.
- Le modèle graphique de la fiche A6 est agrandi proportionnellement pour les formats A5 et A4.
- Avant l'export, l'utilisateur peut modifier la désignation, la famille, la garantie, les indices, la classe énergétique, la consommation, la disponibilité des pièces détachées et les caractéristiques techniques (une ligne par caractéristique).
- Les corrections saisies sont appliquées au PDF exporté. Elles restent locales à la préparation en cours et ne modifient pas automatiquement le catalogue commun D1 ; cela évite qu'une correction propre à une fiche en magasin écrase les données partagées pour tous.


<!-- Cloudflare Pages redeploy trigger: verify API release 2026-12-19-makeleclercproduct-fix-2 at /api/health. -->


## A6 PDF layout refinements
- The product brand is editable in the product card and printed as a compact badge beside the product family.
- The title and photo area uses a tighter vertical layout, with the family/brand badges directly beneath.
- Warranty text is wrapped inside a taller bordered card (up to three lines), preventing long legal wording from extending outside the page.
- A5 and A4 export inherit the same improved layout proportionally.


## Laptop titles and technical-field prioritization
- The product headline is shortened to the actual model and screen size (for example, "MacBook Air 13,6 pouces"); brand and technical data are not repeated in the heading.
- For laptops, TechSheet prioritizes screen size, native resolution, processor model/core count, RAM, SSD capacity, then system/connectivity or graphics.
- Generic labels such as "Marque du processeur" and "Détail" are filtered from the six printed characteristic slots.
- Product/D1 cache schema is versioned to force old, unstructured cards to be looked up again after this mapping change.


## Fixed technical-specification templates

TechSheet uses a fixed six-field structure per product family. Source websites and manufacturers supply values only; scraped attribute names are never copied directly into the PDF headings. Missing facts remain marked "À compléter" for manual correction.

- **Smartphones / tablets:** Écran; Processeur; Mémoire / stockage; Appareils photo; Batterie; Connectivité.
- **Laptops:** Écran; Processeur; Mémoire vive; Stockage; Graphismes; Système / connectivité.
- **Televisions:** Écran; Résolution; Fluidité / HDR; Smart TV / système; Audio; Connectique.
- **Culture:** Auteur / marque; Format / édition; Genre / thème; Contenu; Compatibilité; Public conseillé.
- **Permanent / seasonal bazaar:** Usage / fonction; Capacité; Puissance / autonomie; Fonctions principales; Matériaux / conception; Accessoires inclus.
- **Other categories:** Type / technologie; Capacité / puissance; Fonctions clés; Connectivité; Compatibilité; Accessoires inclus.

The order and labels remain identical for all products within a family. Product-specific source values fill only the corresponding approved fields. Values that cannot be verified are not replaced with unrelated attributes; they remain manually editable as "À compléter". PDF export is prevented until at least one genuine technical value has been supplied.


Implementation note: the current fixed templates are enforced by the API mapping layer, including the HTML-page parser and curated catalogue path. A new schema version invalidates older dynamic-label records in D1; missing slots remain editable as `À compléter` and are not filled with unrelated scraped attributes.


## Tablet family template
- Galaxy Tab / Android tablets are detected before smartphone naming rules, so "Galaxy Tab" is not misclassified as a phone.
- Tablets are assigned to the Multimedia family and use the fixed six fields: Écran; Processeur; Mémoire / stockage; Appareils photo; Batterie; Connectivité.
- Verified catalogue entry added for EAN 8806097855040 (Samsung Galaxy Tab A11+ Wi-Fi 128 Go).
- The tablet-specific catalogue schema invalidates older records where the family was "Autre" or smartphone specs were empty.


## PC portable detection
- The E.Leclerc category string "PC Portable" is explicitly recognized as a laptop, in addition to "ordinateur portable", laptop and MacBook.
- The six-field laptop template is applied to EAN 0199274055424 (Lenovo IdeaPad Slim 3 15AMN8): Écran; Processeur; Mémoire vive; Stockage; Graphismes; Système / connectivité.
- The verified record includes the 8.6/10 repairability index and the E.Leclerc notice that the charger is not supplied.


## Product-family and parser audit (schema v16)
- Fixed family detection now uses accent-normalized, word-bounded phrases, preventing "jeu de société" from being misclassified because of the substring "été".
- Added classification coverage for Xiaomi Pad / Redmi Pad / OnePlus Pad / Honor Pad / MatePad / Lenovo Tab / Surface tablets; desktop PCs; audio products; peripherals; appliances; lighting; toys and board games.
- Added fixed templates for desktop PCs, monitors and audio products.
- Expanded the HTML fallback parser's likely-label list to include processor, RAM, storage, SSD, camera, battery, graphics, capacity, format, weight and dimensions.
- Improved laptop screen-size handling for values in inches or centimetres and added title-based fallbacks for processor, RAM, SSD, graphics and operating system.
- Removed a duplicate Samsung Neo QLED EAN entry so the catalogue contains one canonical record per EAN.
- Bumped the D1 schema threshold to v14 so older dynamically mapped product records are looked up again instead of replayed.

### Additional v16 validation
- Laptop titles now accept quoted display sizes such as "15,6" and extract known CPU, RAM, SSD, graphics and Windows values from the title when the structured source omits an attribute.
- TV resolution can be filled from an explicit title token such as 4K or Full HD, but no resolution is guessed when the title does not state it.
- Regression checks covered PC portable, desktop PC, Xiaomi Pad / Redmi Pad / Galaxy Tab, smartphone, TV, audio devices, appliances, culture, seasonal bazaar and permanent bazaar.
- The current verified catalogue has 10 unique EANs and no duplicate keys. Two entries intentionally retain one "À compléter" field each because the source record does not yet contain a reliable value: Samsung Neo QLED 65 QN72H (audio) and Hisense 65E7S (connectique).
## Enrichment merge and Redmi Note 14 5G
- Added verified record for EAN 6932554405632 (Xiaomi Redmi Note 14 5G 8/256 Midnight Black).
- E.Leclerc remains the primary source for product designation, storage, energy class D, repairability index 8.1/10, legal warranty and spare-parts availability.
- Xiaomi's official specification page is used to complete the exact processor and full camera array (108+8+2 MP rear, 20 MP front), display, charging and connectivity.
- Leclerc crawler enrichment now merges fixed slots one-by-one; a secondary page can fill a missing characteristic even when the total number of completed slots does not increase.
- Bumped cached catalogue schema to v17.
- Complementary semicolon-separated connectivity facts are now merged too, so a page that adds Wi-Fi or NFC can enrich a slot that already contains 5G / Bluetooth / SIM.

## AirPods / headphone template (schema v19)
- Added a dedicated verified catalogue record for EAN 0195951378718 (Apple AirPods 5 with wireless MagSafe charging case and ANC).
- Family detection now recognizes AirPods as Multimedia / audio.
- Product title is normalized to `AirPods 5`, without the long retail description.
- The fixed audio template maps earbud type, audio features, ANC/microphones, autonomy/charging, Bluetooth/case and protection/accessories.
- E.Leclerc fields (semi-in-ear, ANC, microphone, TWS, Bluetooth, fast charge, case included, no charging adapter, 2-year warranty) are prioritized; Apple official specifications complete ANC autonomy (5 h / 22 h), Bluetooth 5.3, IP57 and case charging options.
- Additional test fix: the canonical microphone slot preserves the `Micros / appels` source label and the generic audio template labels binary fast-charge information explicitly.

## Acer Swift Lite 16 — EAN 4711474426161 (schema v24)
- The long E.Leclerc title is normalized to `Acer Swift Lite 16` using model reference SFL16-31P-3217.
- The laptop mapper now handles Intel Core i3-N-series nomenclature (for example Core i3-N355), combines manufacturer/model/clock/core count, and accepts GPU manufacturer fields from Acer-style technical specifications.
- Verified fields: 16-inch IPS WUXGA 1920×1200 screen, Intel Core 3 N355 octa-core at 1.90 GHz, 8 GB LPDDR5, 512 GB M.2 PCIe SSD, integrated Intel Graphics, Windows 11 Home, Wi-Fi 6 and Bluetooth 5.0.
- E.Leclerc lists repairability 6.8/10, legal warranty 2 years and spare parts availability as No.
## Universal E.Leclerc extraction correction (schema v25)
- The crawler now requests `return_page_source=true` to obtain raw HTML; this is supported by Piloterr's Website Crawler documentation.
- The rendering fallback is now activated based on the number of genuinely populated technical slots (`meaningfulSpecCount`), not the length of the fixed six-slot array. Previously `specs.length` was always six, so rendering was never triggered even when all slots were `À compléter`.
- The E.Leclerc parser now checks the full page and every `Caractéristiques` section, then combines distinct attribute pairs. It no longer selects only the last matching section, which could be an empty duplicate for mobile/desktop markup.
- The TV mapper recognises common E.Leclerc labels including screen size, technology HD, compatible HDR, refresh rate, total audio power, Smart TV, Wi-Fi, Bluetooth, CI+ and tuner data; it also uses the product description for HDR/audio/OS detail.
- Added a verified regression record for TCL 65QLED810L, EAN 5901292531300, based on the E.Leclerc product page and TCL product-family documentation.
- The D1 schema threshold was bumped to v25 to bypass previous incomplete cached mappings.
- TV canonical slots (`Fluidité / HDR` and `Smart TV / système`) now survive the second normalization pass; the enrichment notice counts genuinely populated fields instead of six fixed placeholders. Schema v26.

- TV description parsing now keeps the screen technology, detailed HDR formats and audio features in their correct separate slots. Tuner data is cleaned before being added to Connectique. Schema v27.

- French accented words such as `Résolution` and `Taux de rafraîchissement` are now respected as boundaries when splitting E.Leclerc descriptions. This prevents screen and audio text from swallowing the next characteristic. Schema v28.

- Dynamic E.Leclerc products now trigger page enrichment when fewer than 5 of 6 technical slots are populated; the JS-rendered browser fallback also runs until at least 5 slots are filled. This trades more Piloterr credits for fewer incomplete product sheets. Crawler cost is 1 credit and browser rendering is 2 credits per successful request according to Piloterr documentation. Schema v29.

## Brand logos in product sheets
- The PDF now shows a compact brand logo and readable wordmark above the product title in the top-left area, next to the product image.
- Recognized brands use Simple Icons SVG assets when available (`https://cdn.simpleicons.org/:icon_slug`). If unavailable, the tool falls back to the brand website favicon. The brand name remains printed if no image can be retrieved.
- The image proxy allow-list includes only the Simple Icons CDN and Google favicon hosts for this feature. SVG is accepted only from `cdn.simpleicons.org` and rasterized to PNG in the browser before PDF embedding.
- Brand resolution uses explicit brand metadata first, then a recognizable brand name in the product title or brand/system specification fields.
## OPPO Reno13 F 5G — EAN 3662515086695 (schema v30)
- Added an exact curated record for the E.Leclerc pack `Pack OPPO Reno 13 F 5G 8/256 Graphite Grey + SuperVOOC 45W Power Adapter + Coque`.
- Brand metadata is inferred from the product title when Piloterr omits its manufacturer field. OPPO and other Android brands are included in smartphone family and technical-template detection.
- Title is normalized to `Reno13 F 5G 256 Go` with `OPPO` kept in the separate brand field.
- Six specification slots are populated from OPPO France official specs: 6.67-inch FHD+ AMOLED 120 Hz; Snapdragon 6 Gen 1; 8 GB LPDDR4X/256 GB UFS 3.1; 50+8+2 MP rear and 32 MP front cameras; 5800 mAh/45 W SUPERVOOC; 5G/Wi-Fi 5/Bluetooth 5.1/NFC/dual SIM/USB-C/ColorOS 15.
- E.Leclerc's product listing confirms the pack contents and energy class B. Repairability index/class and spare-parts duration are intentionally omitted because they were not verified for this exact bundle EAN.
- Curated response preserves an existing product image from the shared D1 catalogue if the curated record has no image.
- Product URL extraction now searches nested Piloterr payloads and will not crawl the E.Leclerc homepage when an actual product page URL is missing.
## TCL 501 — EAN 4894461985282 (schema v31)
- This EAN is classified as `Smartphone` / `multimedia` even when Piloterr labels the product as `Autre` and the title begins `50 501` without repeating the TCL brand.
- The long title is normalized to `501`; the brand remains a separate `TCL` field/logo.
- Six stable smartphone criteria are populated from the exact E.Leclerc listing and TCL's official product page/manual: 6-inch IPS TFT qHD+ 540×1092 60 Hz; MediaTek Helio G36/MTK 6765V_XBA octa-core up to 2.2 GHz; 2 GB RAM/32 GB storage/microSD to 1 TB; rear 5 MP/front 2 MP; 3000 mAh; 4G dual nano-SIM, Wi-Fi 5, Bluetooth 5.1, USB-C, 3.5 mm jack and Android 14 Go.
- E.Leclerc lists the exact EAN and a two-year legal warranty. Energy class and repairability index/class remain blank because no matching exact-EAN authoritative value was confirmed (secondary sources disagree on the repairability score).
- If the previous shared D1 catalogue contains the valid product image, the curated response keeps it when this new curated record is saved.
- Smartphone title parsing now reads retailer format `2 Go 32 Go` as 2 GB RAM + 32 GB storage, and explicitly strips `Android 14 Go edition` before attempting a storage-number fallback. Schema v32.
