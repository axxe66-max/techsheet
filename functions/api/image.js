function allowedImageHost(host) {
  const value = String(host || "").toLowerCase();
  return value === "e.leclerc" ||
    value.endsWith(".e.leclerc") ||
    value === "filerobot.com" ||
    value.endsWith(".filerobot.com") ||
    value === "samsung.com" ||
    value.endsWith(".samsung.com") ||
    value === "hisense.fr" ||
    value.endsWith(".hisense.fr") ||
    value === "hisense.com" ||
    value.endsWith(".hisense.com") ||
    value === "apple.com" ||
    value.endsWith(".apple.com") ||
    value === "cdn.simpleicons.org" ||
    value === "www.google.com" ||
    value === "google.com" ||
    value === "gstatic.com" ||
    value.endsWith(".gstatic.com");
}

export async function onRequestGet({ request }) {
  const requestUrl = new URL(request.url);
  const targetText = requestUrl.searchParams.get("url") || "";
  let target;
  try {
    target = new URL(targetText);
  } catch {
    return new Response("URL d'image invalide.", { status: 400 });
  }

  if (target.protocol !== "https:" || !allowedImageHost(target.hostname) || target.port) {
    return new Response("Hôte d'image non autorisé.", { status: 403 });
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: { "Accept": "image/webp,image/png,image/jpeg,image/*;q=0.8" },
      redirect: "follow"
    });
    if (!upstream.ok) return new Response("Image indisponible.", { status: upstream.status });
    const finalUrl = new URL(upstream.url || target.toString());
    if (!allowedImageHost(finalUrl.hostname)) {
      return new Response("Redirection d'image non autorisée.", { status: 403 });
    }

    const upstreamType = (upstream.headers.get("content-type") || "").split(";")[0].toLowerCase();
    const type = upstreamType === "image/pjpeg" ? "image/jpeg" : upstreamType;
    if (
      !["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(type) ||
      (type === "image/svg+xml" && finalUrl.hostname !== "cdn.simpleicons.org")
    ) {
      return new Response("Le contenu récupéré n'est pas une image autorisée.", { status: 415 });
    }

    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > 4 * 1024 * 1024) {
      return new Response("Image trop volumineuse.", { status: 413 });
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("TechSheet image proxy error:", error);
    return new Response("Impossible de récupérer l'image du produit.", { status: 502 });
  }
}
