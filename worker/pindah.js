/*
  RUMATIKA — pengalihan alamat lama ke https://rumatika.id

  - www.rumatika.id           → 301 ke rumatika.id (alamat sama).
  - *.workers.dev (alamat lama):
      halaman (dibuka di browser) → halaman kecil yang membawa progres siswa
                                    (localStorage) ke rumatika.id/pindah/, lalu
                                    membuka alamat yang sama di rumatika.id.
      berkas lain                 → 301 ke rumatika.id.
      /api/* dan /sw.js           → tetap dilayani seperti biasa
                                    (aplikasi lama dan notifikasi tidak putus).
*/

export const DOMAIN = "rumatika.id";
const SITUS = "https://" + DOMAIN;

/* Karya yang berpindah fase: alamat folder lama -> baru. */
const PINDAH_FASE = {
  "/karya/fase-e/misteri-transaksi": "/karya/fase-f/misteri-transaksi",
  "/karya/fase-e/brankas-menara-pola": "/karya/fase-f/brankas-menara-pola",
  "/karya/fase-e/simpang-kendali": "/karya/fase-f/simpang-kendali"
};

function jalurBaru(jalur) {
  const m = jalur.match(/^(\/karya\/[^/]+\/[^/]+)(\/.*)?$/);
  return m && Object.hasOwn(PINDAH_FASE, m[1]) ? PINDAH_FASE[m[1]] + (m[2] || "/") : jalur;
}

function tujuan(url) {
  return SITUS + jalurBaru(url.pathname) + url.search;
}

function halamanPindah(url) {
  const ke = JSON.stringify(tujuan(url));
  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<link rel="canonical" href=${ke}>
<title>Rumatika pindah ke rumatika.id</title>
<noscript><meta http-equiv="refresh" content="0;url=${tujuan(url).replace(/"/g, "&quot;")}"></noscript>
<style>body{font:16px/1.5 system-ui,sans-serif;color:#17223b;background:#f4f7fc;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:20px}a{color:#1f5fd6}</style>
</head><body>
<p>Rumatika sudah pindah ke <b>rumatika.id</b>.<br>Sedang membuka alamat baru&hellip;</p>
<p><a id="ke" href=${ke}>Buka rumatika.id</a></p>
<script>
(function () {
  var ke = ${ke} + location.hash;
  var BENDERA = "rumatika:pindah-ke-domain";
  try {
    if (localStorage.getItem(BENDERA) !== "1" && localStorage.length > 0) {
      var data = {};
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var v = localStorage.getItem(k);
        if (k && v != null && k !== BENDERA && v.length <= 300000) data[k] = v;
      }
      var bytes = new TextEncoder().encode(JSON.stringify({ t: ke.slice(${JSON.stringify(SITUS)}.length), d: data }));
      var bin = "";
      for (var j = 0; j < bytes.length; j += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(j, j + 8192));
      var isi = btoa(bin).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
      if (isi.length < 1800000) {
        localStorage.setItem(BENDERA, "1");
        location.replace(${JSON.stringify(SITUS)} + "/pindah/#" + isi);
        return;
      }
    }
  } catch (e) { /* lanjut tanpa membawa progres */ }
  location.replace(ke);
})();
</script>
</body></html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "origin",
      "x-robots-tag": "noindex"
    }
  });
}

/* Mengembalikan Response pengalihan, atau null jika permintaan dilayani seperti biasa. */
export function alihkan(request, url) {
  const host = url.hostname;

  if (host === "www." + DOMAIN) {
    return Response.redirect(tujuan(url), 301);
  }

  if (host.endsWith(".workers.dev")) {
    if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return null;
    const halaman =
      request.method === "GET" &&
      (request.headers.get("sec-fetch-dest") === "document" ||
        (request.headers.get("accept") || "").includes("text/html"));
    if (halaman) return halamanPindah(url);
    return Response.redirect(tujuan(url), 301);
  }

  const baru = jalurBaru(url.pathname);
  if (baru !== url.pathname) return Response.redirect(url.origin + baru + url.search, 301);

  return null;
}
