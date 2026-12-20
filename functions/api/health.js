function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestGet({ env }) {
  const db = env && env.TECHSHEET_DB;
  if (!db) {
    return json({
      ok: false,
      apiRelease: "2026-12-20-tcl-501-smartphone-classification-v32",
      d1Configured: false,
      message: "La liaison TECHSHEET_DB n'est pas disponible dans cet environnement Cloudflare."
    }, 503);
  }

  try {
    const products = await db.prepare("SELECT COUNT(*) AS count FROM products").first();
    const cache = await db.prepare("SELECT COUNT(*) AS count FROM lookup_cache").first();
    return json({
      ok: true,
      apiRelease: "2026-12-20-tcl-501-smartphone-classification-v32",
      d1Configured: true,
      tablesAccessible: true,
      productsCount: Number(products && products.count || 0),
      cachedLookupsCount: Number(cache && cache.count || 0),
      message: "La base D1 est connectée et les deux tables sont accessibles."
    });
  } catch (error) {
    console.error("TechSheet D1 health check failed:", error);
    return json({
      ok: false,
      apiRelease: "2026-12-20-tcl-501-smartphone-classification-v32",
      d1Configured: true,
      tablesAccessible: false,
      message: "La liaison existe, mais les tables D1 sont inaccessibles. Vérifiez le schéma SQL.",
      technicalError: String(error && error.message || error).slice(0, 250)
    }, 500);
  }
}
