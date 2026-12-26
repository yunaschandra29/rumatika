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
  /* pintu Guru dan Murid: dipakai di gerbang /kelas/ dan di halaman masuk keduanya */
  var DALAM = {
    guru: '<rect width="200" height="310" fill="#E4ECFD"/><path d="M0 250h200v60H0z" fill="#B9CBFF"/><g transform="translate(18)"><rect x="24" y="52" width="152" height="112" rx="6" fill="#0F1E45"/>' +
      [0, 1, 2].map(function (b) { return [0, 1, 2, 3].map(function (k) { return '<rect x="' + (36 + k * 33) + '" y="' + (64 + b * 31) + '" width="28" height="25" rx="4" fill="' + ((b === 1 && k === 2) || (b === 2 && k === 1) ? "#FFD240" : b === 2 && k === 3 ? "#24386A" : "#7097FF") + '"/>'; }).join(""); }).join("") +
      '<path d="M40 214h120v10H40zM52 224h8v52h-8zM140 224h8v52h-8z" fill="#183A8C"/><path d="M104 188h34v26h-34z" fill="#2554D6"/><path d="M62 206h30v8H62z" fill="#FFD240"/></g>',
    murid: '<rect width="200" height="310" fill="#DDF1F6"/><path d="M0 214q50-34 100-12t100-14v122H0z" fill="#8CCBDA"/><g transform="translate(184) scale(-1 1)"><path d="M34 286c70-6 120-24 92-52s-86-18-70-52 74-18 84-58" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M34 286c70-6 120-24 92-52s-86-18-70-52 74-18 84-58" fill="none" stroke="#0B7896" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>' +
      '<circle cx="34" cy="286" r="13" fill="#0F1E45"/><circle cx="128" cy="236" r="13" fill="#2554D6"/><circle cx="56" cy="184" r="13" fill="#2554D6"/><path d="M140 126V66" stroke="#0F1E45" stroke-width="5" stroke-linecap="round"/><path d="M142 68l38 14-38 15z" fill="#FFD240"/><path d="M26 92l22-38 22 38z" fill="none" stroke="#0B7896" stroke-width="5" stroke-linejoin="round"/></g>'
  };
  function pintu(j) {
    return '<span class="k-pintu k-p-' + j + '" aria-hidden="true"><span class="k-celah"><svg viewBox="0 0 200 310" preserveAspectRatio="xMidYMid slice">' + DALAM[j] + '</svg><span class="k-daun"><i></i><i></i><u></u></span></span></span>';
  }
  /* halaman masuk: papan berwarna dengan pintu terbuka, isian di sebelahnya */
  function ruang(j, judul, teks, isi) {
    return '<div class="k-ruang k-r-' + j + '"><div class="k-r-papan"><div><h1>' + judul + "</h1><p>" + teks + "</p></div>" + pintu(j) + '</div><div class="k-r-isi">' + isi + "</div></div>";
  }
  /* nama topik TKA Bisa!, dipakai halaman guru dan Dasbor Founder */
  var TOPIK_TKA = {"b1": "Bilangan Real dan Estimasi", "b2": "Faktorisasi Prima, FPB, dan KPK", "b3": "Rasio, Skala, dan Laju", "b4": "Perbandingan Senilai dan Berbalik Nilai", "a1": "Bentuk Aljabar", "a2": "Persamaan dan Pertidaksamaan Linear", "a3": "Sistem Persamaan Linear Dua Variabel", "a4": "Relasi dan Fungsi", "a5": "Barisan dan Deret", "g1": "Hubungan Antarsudut", "g2": "Teorema Pythagoras", "g3": "Kekongruenan dan Kesebangunan", "g4": "Jaring-jaring Bangun Ruang", "g5": "Transformasi Geometri", "g6": "Keliling, Luas, dan Volume", "d1": "Penyajian Data", "d2": "Pemusatan dan Penyebaran Data", "d3": "Peluang"};

  return { TOPIK_TKA: TOPIK_TKA, pintu: pintu, ruang: ruang, $: $, esc: esc, kabar: kabar, api: api, karya: daftarKarya, dialog: dialog, yakin: yakin, salin: salin };
})();
