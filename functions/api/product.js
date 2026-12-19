const VERIFIED_PRODUCTS = {
  "8806097322672": {
    ean: "8806097322672",
    found: true,
    name: "Samsung The Frame TV 65'' QLED 2025",
    brand: "Samsung",
    category: "Téléviseur",
    family: "multimedia",
    warranty: "2 ans",
    image: "",
    specs: [
      { label: "Écran", value: "65 pouces (163 cm), QLED 4K UHD 3840 × 2160" },
      { label: "Fréquence", value: "100 Hz" },
      { label: "Smart TV", value: "Tizen" },
      { label: "Connectivité", value: "Wi-Fi et Bluetooth" },
      { label: "Audio", value: "Puissance totale : 40 W" },
      { label: "Fixation", value: "Norme VESA 400 × 300 mm" }
    ],
    sources: [
      { label: "E.Leclerc - fiche produit", url: "https://www.e.leclerc/fp/samsung-the-frame-tv-65-qled-2025-8806097322672" },
      { label: "Samsung - fiche officielle", url: "https://www.samsung.com/fr/lifestyle-tvs/the-frame/ls03f-65-inch-art-store-black-tq65ls03fauxxc/" }
    ],
    notice: "Caractéristiques reprises en priorité de la fiche E.Leclerc. Les caractéristiques complémentaires sont sourcées fabricant."
  },
  "8806099121037": {
    ean: "8806099121037",
    found: true,
    name: "Samsung Neo QLED 65 pouces 4K QN72H (2026)",
    brand: "Samsung",
    category: "Téléviseur",
    family: "multimedia",
    warranty: "2 ans",
    image: "",
    specs: [
      { label: "Écran", value: "65 pouces (163 cm), Neo QLED" },
      { label: "Image", value: "4K UHD 3840 × 2160, Quantum Mini LED et Quantum Dot" },
      { label: "Fluidité", value: "50 Hz natif, DLG 120 Hz" },
      { label: "Processeur", value: "NQ4 AI" },
      { label: "Smart TV", value: "Tizen, Samsung Vision AI" },
      { label: "Connectivité", value: "3 HDMI, 2 USB-A, Wi-Fi 5, Bluetooth 5.3" }
    ],
    sources: [
      { label: "Samsung - fiche officielle", url: "https://www.samsung.com/fr/tvs/qled-tv/qn72h-65-inch-neo-qled-4k-mini-led-smart-tv-tq65qn72hauxxc/" },
      { label: "Fnac - fiche produit", url: "https://www.fnac.com/mp56861826/TV-QLED-Samsung-TQ65QN72HAU-65-pouces-4K-UHD-Noir/w-4" },
      { label: "El Corte Inglés - caractéristiques", url: "https://www.elcorteingles.pt/tecnologia/A202004967-tv-samsung-neo-qled-65-165-cm-65qn72h/" }
    ],
    notice: "Caractéristiques recoupées avec la fiche officielle Samsung et des fiches distributeurs. Vérifiez la référence exacte avant impression."
  },
  "6942351431710": {
    ean: "6942351431710",
    found: true,
    name: "Hisense 65E7S - TV QLED 4K UHD 65 pouces",
    brand: "Hisense",
    category: "Téléviseur",
    family: "multimedia",
    warranty: "2 ans",
    image: "",
    specs: [
      { label: "Taille écran", value: "65 pouces (164 cm)" },
      { label: "Image", value: "QLED - 4K UHD 3840 × 2160" },
      { label: "HDR", value: "Dolby Vision IQ, Dolby Vision, HDR10+, HDR10 et HLG" },
      { label: "Smart TV", value: "VIDAA Smart OS" },
      { label: "Jeu vidéo", value: "Dalle 60 Hz ; VRR jusqu'à 120 Hz en 2K" },
      { label: "Audio", value: "2 × 10 W, Dolby Atmos et DTS:X" }
    ],
    sources: [
      { label: "Fiche produit Hisense", url: "https://hisense.fr/produit/televiseurs/hi-qled/TV-SET-65E7S-HSN/p/000000000020018153" },
      { label: "Fiche technique Hisense (PDF)", url: "https://www.hisense.pt/wp-content/uploads/2026/03/PT-Hisense-Ficha-E7S.pdf" },
      { label: "Garantie légale - MDA", url: "https://www.mda-electromenager.com/fr/a/tv-led-65-hisense-65e7s" }
    ],
    notice: "Caractéristiques recoupées avec la documentation fabricant. Vérifiez la référence exacte avant impression."
  }
};

function json(data, status = 200, maxAge = 3600) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=" + maxAge
    }
  });
}

function isValidEan13(code) {
  if (!/^\d{13}$/.test(code)) return false;
  const sum = code.slice(0, 12).split("").reduce((total, digit, index) => {
    return total + Number(digit) * (index % 2 === 0 ? 1 : 3);
  }, 0);
  return (10 - (sum % 10)) % 10 === Number(code[12]);
}

function clean(value) {
  return typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";
}

function firstText(...values) {
  for (const value of values) {
    const text = clean(value);
    if (text) return text;
  }
  return "";
}

function makeLeclercProduct(raw, ean) {
  if (!raw || typeof raw !== "object") return null;
  const responseEan = firstText(raw.ean, raw.data_layer && raw.data_layer.ean);
  if (responseEan && responseEan !== ean) return null;

  const title = firstText(raw.title, raw.name, raw.data_layer && raw.data_layer.name);
  if (!title) return null;

  const specs = [];
  const ignore = /^(ean|code.?barre|prix|price|stock|vendeur|seller|offre|offer|eco.?contribution|disponibilit|availability|avis|rating|note|livraison|delivery|cat.gorie|category|marque|brand)$/i;

  function addSpec(labelValue, valueValue) {
    const label = clean(labelValue);
    let value = "";
    if (Array.isArray(valueValue)) value = valueValue.map(clean).filter(Boolean).join(", ");
    else value = clean(valueValue);
    if (!label || !value || ignore.test(label) || specs.length >= 6) return;
    if (specs.some(item => item.label.toLowerCase() === label.toLowerCase())) return;
    specs.push({ label: label.slice(0, 32), value: value.slice(0, 180) });
  }

  const candidates = [
    raw.attributes, raw.product_attributes, raw.characteristics,
    raw.specifications, raw.technical_features, raw.features,
    raw.caracteristiques, raw.caractéristiques
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      for (const entry of candidate) {
        if (typeof entry === "string") {
          const match = entry.match(/^([^:：]{1,32})\s*[:：]\s*(.+)$/);
          if (match) addSpec(match[1], match[2]);
        } else if (entry && typeof entry === "object") {
          addSpec(
            firstText(entry.label, entry.name, entry.key, entry.title, entry.attribute, entry.libelle),
            entry.value ?? entry.values ?? entry.content ?? entry.valeur
          );
        }
      }
    } else if (candidate && typeof candidate === "object") {
      for (const [label, value] of Object.entries(candidate)) addSpec(label, value);
    }
    if (specs.length >= 6) break;
  }

  const section = firstText(raw.data_layer && raw.data_layer.section, raw.section);
  const category = firstText(raw.data_layer && raw.data_layer.category, raw.category);
  const familyText = (section + " " + category + " " + title).toLowerCase();
  let family = "autre";
  if (/télé|tv|smartphone|tablette|ordinateur|pc|audio|multim.dia|console|écran/.test(familyText)) family = "multimedia";
  else if (/jardin|piscine|barbecue|chauffage|ventilat/.test(familyText)) family = "bazar-saisonnier";
  else if (/livre|musique|dvd|papeterie/.test(familyText)) family = "culture";
  else if (/maison|cuisine|rangement|outil|bricolage/.test(familyText)) family = "bazar-permanent";

  let productUrl = firstText(raw.url, raw.product_url, raw.canonical_url);
  if (!productUrl && raw.offer && raw.offer.elected_offer && raw.offer.elected_offer.slug) {
    productUrl = new URL(raw.offer.elected_offer.slug, "https://www.e.leclerc/").toString();
  }
  if (!productUrl) productUrl = "https://www.e.leclerc/";

  const image = firstText(raw.image, raw.image_url, raw.data_layer && raw.data_layer.image);
  const warranty = firstText(raw.warranty, raw.guarantee, raw.garantie);
  if (warranty) addSpec("Garantie", warranty);

  return {
    ean,
    found: true,
    name: title,
    brand: firstText(raw.brand, raw.data_layer && raw.data_layer.brand),
    category,
    family,
    warranty,
    image,
    specs,
    sources: [{ label: "E.Leclerc - fiche produit", url: productUrl }],
    notice: specs.length
      ? "Fiche E.Leclerc prioritaire. Vérifiez les caractéristiques avant impression."
      : "Produit retrouvé sur E.Leclerc, mais les caractéristiques techniques détaillées ne sont pas fournies par la réponse. Vérifiez la fiche source avant impression."
  };
}

async function lookupLeclerc(ean, apiKey) {
  if (!apiKey) return { unavailable: true };
  const lookupUrl = new URL("https://api.piloterr.com/v2/eleclerc/product");
  lookupUrl.searchParams.set("query", ean);
  const response = await fetch(lookupUrl.toString(), {
    headers: { "Accept": "application/json", "x-api-key": apiKey }
  });
  if (response.status === 404) return { notFound: true };
  if (response.status === 401) return { error: "La clé de recherche E.Leclerc n'est pas valide." };
  if (response.status === 402) return { error: "Le solde de crédits de recherche E.Leclerc est épuisé." };
  if (response.status === 429) return { error: "La limite de débit du fournisseur E.Leclerc est temporairement atteinte." };
  if (!response.ok) return { error: "La recherche E.Leclerc est momentanément indisponible (HTTP " + response.status + ")." };
  const raw = await response.json();
  const product = makeLeclercProduct(raw, ean);
  return product ? { product } : { notFound: true };
}

function mapDatakick(item, ean) {
  if (!item || typeof item !== "object") return null;
  const name = firstText(item.name, item.title, item.product_name, item.productName);
  if (!name) return null;
  const specs = [];
  const add = (label, value) => {
    const text = clean(value);
    if (text && specs.length < 6) specs.push({ label, value: text });
  };
  add("Marque", firstText(item.brand_name, item.brand, item.manufacturer));
  add("Modèle", firstText(item.model, item.reference));
  add("Format", item.size);
  add("Description", item.description);
  if (Array.isArray(item.features)) item.features.forEach(feature => {
    if (specs.length < 6 && typeof feature === "string") add("Détail", feature);
  });
  return {
    ean,
    found: true,
    name,
    brand: firstText(item.brand_name, item.brand, item.manufacturer),
    category: "",
    family: "autre",
    warranty: "",
    image: "",
    specs,
    sources: [{ label: "Datakick - base ouverte", url: "https://www.gtinsearch.org/api" }],
    notice: "E.Leclerc n'a pas fourni de fiche pour cet EAN. Données de secours issues d'une base contributive ; vérifiez-les avant impression."
  };
}

async function lookupDatakick(ean) {
  const response = await fetch("https://www.gtinsearch.org/api/items/" + encodeURIComponent(ean), {
    headers: { "Accept": "application/json" },
    cf: { cacheTtl: 86400, cacheEverything: true }
  });
  if (response.status === 404 || !response.ok) return null;
  const raw = await response.json();
  const item = Array.isArray(raw) ? raw[0] : (raw.item || raw.product || raw);
  return mapDatakick(item, ean);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const ean = (url.searchParams.get("ean") || "").trim();
  if (!isValidEan13(ean)) {
    return json({ found: false, error: "Veuillez fournir un EAN-13 valide." }, 400, 60);
  }

  // Local catalogue records are cached facts, originally checked against Leclerc first.
  const verified = VERIFIED_PRODUCTS[ean];
  if (verified) return json(verified, 200, 86400);

  // Primary source: E.Leclerc product catalogue. Piloterr requires a private API key.
  let leclercMessage = "";
  if (env && env.PILOTERR_API_KEY) {
    try {
      const result = await lookupLeclerc(ean, env.PILOTERR_API_KEY);
      if (result.product) return json(result.product, 200, 86400);
      if (result.error) leclercMessage = result.error;
    } catch (error) {
      console.error("E.Leclerc product lookup failed", error);
      leclercMessage = "La recherche E.Leclerc a échoué. Vérifiez la clé API et le solde de crédits.";
    }
  }

  // Secondary source: open product database, only when E.Leclerc has no result.
  try {
    const openRecord = await lookupDatakick(ean);
    if (openRecord) return json(openRecord, 200, 86400);
  } catch (error) {
    console.warn("Datakick lookup failed", error);
  }

  return json({
    found: false,
    ean,
    error: leclercMessage || (env && env.PILOTERR_API_KEY
      ? "EAN valide, mais produit absent du catalogue E.Leclerc et des bases ouvertes consultées."
      : "Catalogue E.Leclerc prioritaire prêt, mais pas encore activé : ajoutez la clé API Piloterr dans Cloudflare. La recherche généraliste n'a pas trouvé ce produit."),
    notice: "Aucune caractéristique n'est inventée lorsque les sources ne permettent pas d'identifier le produit."
  }, 404, 300);
}
