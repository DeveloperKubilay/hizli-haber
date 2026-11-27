const STATIC_ROUTES = {
  "/": {
    title: "Hızlı Haber - Son Dakika ve Güncel Haberler",
    description: "Hızlı Haber - Yeni nesil haberler! En güncel haberleri hızlı ve kolay bir şekilde takip et. Türkiye ve dünya gündeminden anında haberdar ol.",
    canonical: "https://xn--hzl-haber-vpbc.com/"
  },
  "/haberler": {
    title: "Tüm Haberler - Hızlı Haber",
    description: "Teknoloji, bilim, ekonomi, spor ve güncel yaşamdan en son haberler Hızlı Haber'de.",
    canonical: "https://xn--hzl-haber-vpbc.com/haberler"
  },
  "/hizmet-sartlari": {
    title: "Hizmet Şartları ve Kullanım Koşulları - Hızlı Haber",
    description: "Hızlı Haber hizmet şartları, 5651 uyar-kaldır bildirimi, sorumluluk reddi ve kullanım koşulları.",
    canonical: "https://xn--hzl-haber-vpbc.com/hizmet-sartlari"
  },
  "/gizlilik-politikasi": {
    title: "Gizlilik Politikası ve KVKK Aydınlatma Metni - Hızlı Haber",
    description: "Hızlı Haber gizlilik politikası, çerez kullanımı ve 6698 sayılı KVKK kapsamında kişisel verilerin korunması hakkında bilgilendirme.",
    canonical: "https://xn--hzl-haber-vpbc.com/gizlilik-politikasi"
  },
  "/terms": {
    title: "Hizmet Şartları - Hızlı Haber",
    description: "Hızlı Haber hizmet şartları ve kullanım koşulları.",
    canonical: "https://xn--hzl-haber-vpbc.com/hizmet-sartlari"
  },
  "/kaydettigim-haberler": {
    title: "Kaydettiğim Haberler - Hızlı Haber",
    description: "Kaydettiğiniz haberleri görüntüleyin.",
    canonical: "https://xn--hzl-haber-vpbc.com/kaydettigim-haberler",
    noindex: true
  }
};

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : "/";

  // API, XML, statik haberler/haber/new yollarını kendi handler'larına bırak
  if (
    request.method !== "GET" ||
    path.startsWith("/haberler/") ||
    path.startsWith("/haber/") ||
    path.startsWith("/new/") ||
    path.startsWith("/static/") ||
    path.startsWith("/imgs/") ||
    path.endsWith(".xml") ||
    path.endsWith(".txt") ||
    path.endsWith(".json") ||
    path.endsWith(".ico") ||
    path.endsWith(".png")
  ) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  let routeMeta = STATIC_ROUTES[path];

  // /kategori/:category dinamik route'u
  if (!routeMeta && path.startsWith("/kategori/")) {
    const catRaw = decodeURIComponent(path.replace("/kategori/", ""));
    const catTitle = catRaw.charAt(0).toUpperCase() + catRaw.slice(1);
    routeMeta = {
      title: `${catTitle} Haberleri - Hızlı Haber`,
      description: `${catTitle} kategorisindeki en güncel son dakika haberleri ve gelişmeler Hızlı Haber'de.`,
      canonical: `https://xn--hzl-haber-vpbc.com/kategori/${encodeURIComponent(catRaw)}`
    };
  }

  let html = await response.text();

  // Bilinmeyen SPA route'u -> 404 + noindex
  if (!routeMeta) {
    html = html.replace(/<link rel="canonical"[^>]*>/i, "");
    html = html.replace("</head>", `<meta name="robots" content="noindex, nofollow" />\n</head>`);
    return new Response(html, {
      status: 404,
      headers: {
        ...Object.fromEntries(response.headers),
        "content-type": "text/html; charset=UTF-8"
      }
    });
  }

  html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(routeMeta.title)}</title>`);
  html = html.replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${routeMeta.canonical}" />`);
  html = html.replace(/<meta name="description"[^>]*>/i, `<meta name="description" content="${escapeHtml(routeMeta.description)}" />`);
  html = html.replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${routeMeta.canonical}" />`);
  html = html.replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${escapeHtml(routeMeta.title)}" />`);

  if (routeMeta.noindex) {
    html = html.replace("</head>", `<meta name="robots" content="noindex, nofollow" />\n</head>`);
  }

  return new Response(html, {
    status: response.status,
    headers: {
      ...Object.fromEntries(response.headers),
      "content-type": "text/html; charset=UTF-8"
    }
  });
}
