/* RUMATIKA — mencatat kunjungan Toko dan klik tombol Beli (lihat worker/toko.js).
   Yang dikirim hanya jenis klik, nama produk, dan asal tautan; tidak ada data pribadi.
   Tautan promosi: rumatika.id/toko/?dari=mgmp (atau wa, ig, yt, fb, tiktok). */
(function () {
  "use strict";
  if (!/^https?:$/.test(location.protocol)) return;
  function sesi(k) { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, "1"); return true; } catch (e) { return true; } }
  /* perangkat yang pernah membuka Dasbor Founder tidak ikut dihitung */
  try { if (localStorage.getItem("rumatika:founder")) return; } catch (e) { /* abaikan */ }

  function kirim(d) {
    try { fetch("/api/toko", { method: "POST", body: JSON.stringify(d), keepalive: true }).catch(function () {}); } catch (e) { /* abaikan */ }
  }
  function asal() {
    var d = (new URLSearchParams(location.search).get("dari") || "").toLowerCase().replace(/[^a-z]/g, "");
    if (d) return d;
    if (!document.referrer) return "langsung";
    var h = ""; try { h = new URL(document.referrer).hostname; } catch (e) { return "lain"; }
    if (h === location.hostname) return "situs";
    var P = [["google", /(^|\.)google\./], ["ig", /instagram\.com$/], ["yt", /youtube\.com$|youtu\.be$/], ["fb", /facebook\.com$/], ["tiktok", /tiktok\.com$/], ["wa", /whatsapp\.com$|wa\.me$/]];
    for (var i = 0; i < P.length; i++) if (P[i][1].test(h)) return P[i][0];
    return "lain";
  }

  if (sesi("rumatika:toko-buka")) kirim({ jenis: "buka", dari: asal() });
  var akhir = {};
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-produk]");
    if (!a) return;
    var n = a.getAttribute("data-produk"), kini = Date.now();
    if (akhir[n] && kini - akhir[n] < 1000) return;   /* klik ganda dihitung sekali */
    akhir[n] = kini;
    kirim({ jenis: a.hasAttribute("data-minat") ? "minat" : "beli", barang: n, pertama: sesi("rumatika:toko-klik") });
  }, true);
})();
