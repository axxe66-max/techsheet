const SAMPLE_EAN = "0195951411163";

const sampleProduct = {
  ean: SAMPLE_EAN,
  found: true,
  name: "Apple iPhone 18 Pro Max 256 Go - Bordeaux",
  brand: "Apple",
  category: "Smartphone",
  family: "multimedia",
  warranty: "2 ans",
  image: "",
  specs: [
    { label: "Stockage", value: "256 Go" },
    { label: "Écran", value: "Super Retina XDR OLED 6,9 pouces, ProMotion 120 Hz" },
    { label: "Processeur", value: "Puce A20 Pro" },
    { label: "Photo", value: "Caméra principale Fusion 48 MP" },
    { label: "Connectivité", value: "5G, Wi-Fi 7 et Bluetooth 6" },
    { label: "Pièces détachées", value: "Disponibilité annoncée : 7 ans" }
  ],
  sources: [
    { label: "E.Leclerc", url: "https://www.e.leclerc/fp/iphone-18-pro-max-256gb-burgundy-0195951411163" },
    { label: "Auchan", url: "https://www.auchan.fr/apple-iphone-18-pro-max-256go-bordeaux/pr-C1892652" }
  ]
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600"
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

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const ean = (url.searchParams.get("ean") || "").trim();

  if (!isValidEan13(ean)) {
    return json({ found: false, error: "Veuillez fournir un EAN-13 valide." }, 400);
  }

  // This known record is verified against the cited retailer product pages.
  if (ean === SAMPLE_EAN) return json(sampleProduct);

  // General catalogue fallback. The free Explorer tier currently documents
  // 100 combined requests per day; results may be incomplete or absent.
  try {
    const lookupUrl = "https://api.upcitemdb.com/prod/trial/lookup?upc=" + encodeURIComponent(ean);
    const upstream = await fetch(lookupUrl, {
      headers: { "Accept": "application/json" },
      cf: { cacheTtl: 3600, cacheEverything: true }
    });

    if (upstream.status === 429) {
      return json({ found: false, error: "La limite quotidienne de la base de codes-barres est atteinte. Réessayez demain." }, 429);
    }
    if (!upstream.ok) {
      return json({ found: false, error: "La base de produits est momentanément indisponible." }, 502);
    }

    const data = await upstream.json();
    const item = Array.isArray(data.items) ? data.items[0] : null;
    if (!item) {
      return json({ found: false, ean, error: "Produit introuvable dans la base consultée. Vous pouvez compléter la fiche manuellement." }, 404);
    }

    const specs = [];
    const pushSpec = (label, value) => {
      const v = clean(value);
      if (v && specs.length < 6) specs.push({ label, value: v });
    };
    pushSpec("Marque", item.brand);
    pushSpec("Modèle", item.model);
    pushSpec("Couleur", item.color);
    pushSpec("Format", item.size);
    pushSpec("Catégorie", item.category);
    if (!specs.length && item.description) pushSpec("Description", item.description.slice(0, 150));

    const image = Array.isArray(item.images) && item.images.length ? item.images[0] : "";
    return json({
      ean,
      found: true,
      name: clean(item.title) || "Produit identifié",
      brand: clean(item.brand),
      category: clean(item.category),
      family: "autre",
      warranty: "",
      image,
      specs,
      sources: [{ label: "UPCitemdb", url: "https://www.upcitemdb.com/" }],
      notice: "Données issues d'une base de codes-barres ; vérifiez les caractéristiques avant impression."
    });
  } catch (error) {
    return json({ found: false, ean, error: "Impossible de joindre la base de produits pour le moment." }, 502);
  }
}
