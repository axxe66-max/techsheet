const VERIFIED_PRODUCTS = {
  "6942351431710": {
    ean: "6942351431710",
    found: true,
    name: "Hisense 65E7S - TV QLED 4K UHD 65 pouces",
    brand: "Hisense",
    category: "Téléviseur",
    family: "multimedia",
    warranty: "2 ans de garantie légale de conformité",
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
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=" + maxAge
    }
  });
}

function isValidEan13(code) {
  if (!/^\\d{13}$/.test(code)) return false;
  const sum = code.slice(0, 12).split("").reduce((total, digit, index) => {
    return total + Number(digit) * (index % 2 === 0 ? 1 : 3);
  }, 0);
  return (10 - (sum % 10)) % 10 === Number(code[12]);
}

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function firstText(...values) {
  for (const value of values) {
    const text = clean(value);
    if (text) return text;
  }
  return "";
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
  if (Array.isArray(item.features)) {
    item.features.forEach(feature => {
      if (specs.length < 6 && typeof feature === "string") add("Détail", feature);
    });
  }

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
    notice: "Données issues d'une base contributive. Vérifiez les caractéristiques avec le fabricant avant impression."
  };
}

async function lookupDatakick(ean) {
  const response = await fetch("https://www.gtinsearch.org/api/items/" + encodeURIComponent(ean), {
    headers: { "Accept": "application/json" },
    cf: { cacheTtl: 86400, cacheEverything: true }
  });
  if (response.status === 404) return null;
  if (!response.ok) return null;
  const raw = await response.json();
  const item = Array.isArray(raw) ? raw[0] : (raw.item || raw.product || raw);
  return mapDatakick(item, ean);
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const ean = (url.searchParams.get("ean") || "").trim();

  if (!isValidEan13(ean)) {
    return json({ found: false, error: "Veuillez fournir un EAN-13 valide." }, 400, 60);
  }

  const verified = VERIFIED_PRODUCTS[ean];
  if (verified) return json(verified, 200, 86400);

  try {
    const openRecord = await lookupDatakick(ean);
    if (openRecord) return json(openRecord, 200, 86400);
  } catch (error) {
    // A public open database is best-effort; do not make a lookup failure fatal.
    console.warn("Datakick lookup failed", error);
  }

  return json({
    found: false,
    ean,
    error: "EAN valide, mais produit absent du catalogue consulté pour le moment. Ajoutez les informations manuellement ; nous pourrons ensuite enrichir le catalogue commun.",
    notice: "Aucune caractéristique n'est inventée lorsque les sources ne permettent pas d'identifier le produit."
  }, 404, 300);
}
