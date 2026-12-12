const noStore = "private, no-store";

function firstLanguage(value) {
  return value.split(",").map((entry) => {
    const [language, ...params] = entry.trim().toLowerCase().split(";");
    const weight = params.find((param) => param.trim().startsWith("q="));
    return { language, quality: weight ? Number(weight.trim().slice(2)) : 1 };
  }).filter(({ quality }) => quality > 0 && quality <= 1)
    .sort((a, b) => b.quality - a.quality)[0]?.language ?? "";
}

export default function homeLocale(request) {
  const url = new URL(request.url);
  const pass = () => new Response(null, { headers: { "x-middleware-next": "1" } });
  if (url.pathname !== "/" || !["GET", "HEAD"].includes(request.method)) return pass();

  const explicit = request.headers.get("cookie")?.match(/(?:^|;\s*)xtoybox-language=(pt-BR|en|es)(?=;|$)/)?.[1];
  const acceptLanguage = request.headers.get("accept-language");
  const country = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  const countryKnown = /^[A-Z]{2}$/.test(country) && !["XX", "ZZ"].includes(country);

  let path;
  if (explicit) {
    if (explicit !== "pt-BR") path = "/" + explicit + "/";
  } else if (acceptLanguage && (countryKnown ? country !== "BR" : /^en(?:-|$)/.test(firstLanguage(acceptLanguage)))) {
    path = "/en/";
  }

  if (!path) return pass();
  return new Response(null, {
    status: 307,
    headers: { Location: path + url.search, "Cache-Control": noStore, "Vercel-CDN-Cache-Control": "no-store" },
  });
}
