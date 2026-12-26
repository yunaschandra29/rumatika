/* Navigasi bawah dan lembar bawah (bottom sheet) untuk layar HP, lebar sampai 820 px.
   Isinya dibaca dari nav.menu di halaman yang sama, jadi menu tetap diatur di satu tempat.
   Dimuat tepat setelah <header> supaya menu atas tidak sempat berkedip.
   Tanpa JavaScript, menu atas tetap tampil seperti biasa. */
(function () {
  "use strict";
  var menu = document.querySelector(".kepala .menu");
  if (!menu || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;

  /* Tombol utama: akhiran alamat di nav.menu, tulisan pendek, gambar. Sisanya masuk "Lainnya". */
  var UTAMA = [
    ["#beranda", "Beranda", '<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>'],
    ["#semua-karya", "Karya", '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'],
    ["tka/smp/", "TKA Bisa!", '<path d="M6 3.500h12v17H6z"/><path d="M9 9l1.5 1.500L13 8M9 15l1.5 1.500L13 14M15 9.500h.5M15 15.500h.5"/>'],
    ["kelas/", "Kelas", '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.500c0-3.5 2.7-5.5 6-5.500s6 2 6 5.500M15.5 5.200a3.2 3.2 0 0 1 0 5.600M17.5 14.400c2.1.7 3.5 2.5 3.5 5.1"/>']
  ];
  var IKON_LAIN = '<path d="M5 7h14M5 12h14M5 17h14"/>';

  function svg(isi) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + isi + "</svg>"; }
  function siapkan(f) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", f); else f();
  }

  /* ---------- lembar bawah ---------- */
  function buatLembar(id, judul) {
    var d = document.createElement("dialog");
    d.className = "lembar";
    d.id = id;
    d.setAttribute("aria-labelledby", id + "-judul");
    d.innerHTML = '<div class="lembar-kepala"><i class="lembar-pegangan" aria-hidden="true"></i>' +
      '<h2 id="' + id + '-judul">' + judul + '</h2>' +
      '<button type="button" class="lembar-tutup" aria-label="Tutup">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + "</button></div>" +
      '<div class="lembar-isi"></div>';
    document.body.appendChild(d);
    d.querySelector(".lembar-tutup").addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { d.style.transform = ""; });

    /* geser kepala lembar ke bawah untuk menutup */
    var kepala = d.querySelector(".lembar-kepala"), awal = null, jarak = 0;
    kepala.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      awal = e.clientY; jarak = 0;
      kepala.setPointerCapture(e.pointerId);
      d.classList.add("digeser");
    });
    kepala.addEventListener("pointermove", function (e) {
      if (awal === null) return;
      jarak = Math.max(0, e.clientY - awal);
      d.style.transform = "translateY(" + jarak + "px)";
    });
    function lepas(e) {
      if (awal === null) return;
      awal = null;
      d.classList.remove("digeser");
      if (e.type === "pointerup" && jarak > 80) d.close(); else d.style.transform = "";
    }
    kepala.addEventListener("pointerup", lepas);
    kepala.addEventListener("pointercancel", lepas);
    return d;
  }

  /* ---------- navigasi bawah ---------- */
  var semua = [].slice.call(menu.querySelectorAll("a"));
  var pasangan = [], sisa = semua.slice();
  var nav = document.createElement("nav");
  nav.className = "nav-bawah";
  nav.setAttribute("aria-label", "Menu bawah layar");

  UTAMA.forEach(function (u) {
    var asal = semua.filter(function (a) { return a.getAttribute("href").slice(-u[0].length) === u[0]; })[0];
    if (!asal) return;
    sisa.splice(sisa.indexOf(asal), 1);
    var a = document.createElement("a");
    a.href = asal.getAttribute("href");
    a.innerHTML = svg(u[2]) + "<span>" + u[1] + "</span>";
    nav.appendChild(a);
    pasangan.push([asal, a]);
  });

  var lain = document.createElement("button");
  lain.type = "button";
  lain.setAttribute("aria-haspopup", "dialog");
  lain.innerHTML = svg(IKON_LAIN) + "<span>Lainnya</span>";
  nav.appendChild(lain);

  var lembarMenu = buatLembar("lembar-menu", "Menu lainnya");
  var daftar = document.createElement("nav");
  daftar.className = "lembar-menu";
  daftar.setAttribute("aria-label", "Menu lainnya");
  sisa.forEach(function (asal) {
    var a = document.createElement("a");
    a.href = asal.getAttribute("href");
    a.textContent = asal.textContent;
    daftar.appendChild(a);
    pasangan.push([asal, a]);
  });
  lembarMenu.querySelector(".lembar-isi").appendChild(daftar);
  daftar.addEventListener("click", function (e) { if (e.target.closest("a")) lembarMenu.close(); });
  lain.addEventListener("click", function () { lembarMenu.showModal(); });

  function samakan() {
    var diLembar = false;
    pasangan.forEach(function (p) {
      var aktif = p[0].hasAttribute("aria-current");
      if (aktif) p[1].setAttribute("aria-current", "page"); else p[1].removeAttribute("aria-current");
      if (aktif && sisa.indexOf(p[0]) >= 0) diLembar = true;
    });
    lain.classList.toggle("aktif", diLembar);
  }
  new MutationObserver(samakan).observe(menu, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  samakan();
  document.body.appendChild(nav);
  document.documentElement.classList.add("ada-nav-bawah");

  /* ---------- saringan Semua Karya di lembar bawah ---------- */
  siapkan(function () {
    var baris = ["saring-fase", "saring-jenis", "saring-urut"].map(function (id) { return document.getElementById(id); });
    var hitung = document.getElementById("hasil-hitung"), cari = document.querySelector(".saring .cari-wadah");
    if (!baris[0] || !baris[1] || !baris[2] || !hitung || !cari) return;
    var wadah = baris[0].parentNode, hp = matchMedia("(max-width: 820px)");

    var lembar = buatLembar("lembar-saring", "Saring karya");
    var isi = lembar.querySelector(".lembar-isi");
    var kaki = document.createElement("div");
    kaki.className = "lembar-kaki";
    kaki.innerHTML = '<button type="button" class="tombol tombol-garis">Atur ulang</button><button type="button" class="tombol tombol-utama"></button>';
    lembar.appendChild(kaki);
    var ulang = kaki.firstChild, lihat = kaki.lastChild;

    var buka = document.createElement("button");
    buka.type = "button";
    buka.className = "tombol tombol-garis buka-saring";
    buka.setAttribute("aria-haspopup", "dialog");
    cari.parentNode.insertBefore(buka, cari.nextSibling);

    function nilai(el) { var b = el.querySelector('[aria-pressed="true"]'); return b ? b.textContent.trim() : ""; }
    function segarkan() {
      var n = [nilai(baris[0]), nilai(baris[1])].filter(function (v) { return v && v !== "Semua"; }).length;
      buka.innerHTML = svg('<path d="M4 7h16M7 12h10M10 17h4"/>') + "Saring" + (n ? " <b>" + n + "</b>" : "");
      buka.setAttribute("aria-label", n ? "Saring karya, " + n + " saringan aktif" : "Saring karya");
      ulang.disabled = !n;
      var jumlah = parseInt(hitung.textContent, 10) || 0;
      lihat.textContent = jumlah ? "Lihat " + jumlah + " karya" : "Tidak ada karya";
    }
    function tempatkan() {
      if (!hp.matches && lembar.open) lembar.close();
      baris.forEach(function (b) { if (hp.matches) isi.appendChild(b); else wadah.insertBefore(b, cari); });
    }
    /* Pil digambar ulang setiap diketuk; kembalikan fokus papan ketik ke pil yang sama. */
    isi.addEventListener("click", function (e) {
      var b = e.target.closest("button"), induk = b && b.parentNode;
      if (!induk) return;
      var ke = [].indexOf.call(induk.children, b);
      setTimeout(function () { if (lembar.open && induk.children[ke]) induk.children[ke].focus({ preventScroll: true }); }, 0);
    });
    ulang.addEventListener("click", function () {
      [0, 1].forEach(function (i) { var p = baris[i].querySelector("button"); if (p) p.click(); });
    });
    buka.addEventListener("click", function () { lembar.showModal(); });
    lihat.addEventListener("click", function () { lembar.close(); window.scrollTo(0, 0); });
    new MutationObserver(segarkan).observe(hitung, { childList: true, characterData: true, subtree: true });
    if (hp.addEventListener) hp.addEventListener("change", tempatkan);
    tempatkan();
    segarkan();
  });
})();
