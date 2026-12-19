const VERIFIED_PRODUCTS = {
  "8806097322672": {
    ean: "8806097322672",
    found: true,
    name: "Samsung The Frame TV 65 pouces QLED 4K (2025)",
    brand: "Samsung",
    category: "Téléviseur",
    family: "multimedia",
    warranty: "2 ans de garantie légale de conformité",
    image: "",
    specs: [
      { label: "Écran", value: "65 pouces (163 cm), QLED 4K UHD 3840 × 2160" },
      { label: "Fluidité", value: "100 Hz (jusqu'à 144 Hz selon Samsung)" },
      { label: "Processeur", value: "NQ4 AI Gen2" },
      { label: "Affichage", value: "Écran mat sans reflet, Quantum Dot" },
      { label: "Smart TV", value: "Tizen, mode Art et Samsung Vision AI" },
      { label: "Audio", value: "40 W, Dolby Atmos et OTS Lite" }
    ],
    sources: [
      { label: "Samsung - fiche officielle", url: "https://www.samsung.com/fr/lifestyle-tvs/the-frame/ls03f-65-inch-art-store-black-tq65ls03fauxxc/" },
      { label: "E.Leclerc - fiche produit", url: "https://www.e.leclerc/fp/samsung-the-frame-tv-65-qled-2025-8806097322672" },
      { label: "Fnac - fiche technique", url: "https://www.fnac.com/TV-QLED-Samsung-The-Frame-TQ65LS03FA-163-cm-4K-UHD-2025/a21517310/w-4" }
    ],
    notice: "Caractéristiques recoupées avec Samsung et E.Leclerc. Le taux de rafraîchissement dépend du mode d'affichage ; vérifiez la notice avant impression."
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
  if (!/^\d{13}$/.test(code)) return false;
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
