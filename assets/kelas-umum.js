/* RUMATIKA — alat bersama halaman Mode Kelas (guru, murid, Founder) */
window.RK = (function () {
  "use strict";
  var $ = function (s, d) { return (d || document).querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  var tunda, el;
  function kabar(t) {
    if (!el) { el = document.createElement("div"); el.className = "k-kabar"; el.setAttribute("role", "status"); }
    /* dialog modal menutupi halaman, jadi kabar ditaruh di dialog yang sedang terbuka */
    ($("dialog[open]") || document.body).appendChild(el);
    el.textContent = t; el.hidden = false;
    clearTimeout(tunda); tunda = setTimeout(function () { el.hidden = true; }, 3600);
  }
  function api(metode, jalur, isi, token) {
    var kepala = {};
    if (isi !== undefined) kepala["content-type"] = "application/json";
    if (token) kepala.authorization = "Bearer " + token;
    return fetch("/api/kelas/" + jalur, { method: metode, headers: kepala, cache: "no-store", body: isi === undefined ? undefined : JSON.stringify(isi) })
      .catch(function () { throw Object.assign(new Error("Tidak ada sambungan internet. Coba lagi."), { status: 0 }); })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw Object.assign(new Error(d.pesan || "Terjadi kendala. Coba lagi."), { status: r.status });
          return d;
        });
      });
  }
  var karya;
  function daftarKarya() {
    return karya || (karya = fetch("/data/kelas.json").then(function (r) { return r.json(); }).then(function (d) {
      var o = {}; d.karya.forEach(function (k) { o[k.id] = k; }); return o;
    }));
  }
  function dialog(html, kelas) {
    var d = document.createElement("dialog");
    d.className = "k-dlg " + (kelas || "");
    d.innerHTML = '<div class="k-tumpuk">' + html + "</div>";
    d.addEventListener("click", function (e) { if (e.target.closest("[data-tutup]")) d.close(); });
    d.addEventListener("close", function () { if (el && d.contains(el)) document.body.appendChild(el); d.remove(); });
    document.body.appendChild(d); d.showModal();
    return d;
  }
  function yakin(judul, teks, ya, lanjut) {
    var d = dialog("<h2>" + esc(judul) + "</h2><p>" + esc(teks) + '</p><div class="k-baris"><button type="button" class="tombol tombol-utama" data-tutup>Batal</button><button type="button" class="tombol tombol-garis k-bahaya" data-ya>' + esc(ya) + "</button></div>");
    $("[data-ya]", d).onclick = function () {
      this.disabled = true;
      lanjut().then(function () { d.close(); }, function (e) { d.close(); kabar(e.message); });
    };
  }
  function salin(t, ok) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { kabar(ok); }, function () {
      dialog("<h2>Salin teks ini</h2><p>" + esc(t) + '</p><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>');
    });
  }
  return { $: $, esc: esc, kabar: kabar, api: api, karya: daftarKarya, dialog: dialog, yakin: yakin, salin: salin };
})();
