/* RUMATIKA — logika portal
   Semua halaman ada di index.html; alamat setelah tanda # menentukan halaman yang tampil:
   #beranda, #semua-karya, #kamar-belajar, #kamar-main, #laboratorium,
   #fase-a … #fase-f, #karya-<id>, #teras-trik, #panduan-guru, #tentang
   Data dibaca dari data/katalog.js. */
(function () {
  "use strict";

  var K = window.RUMATIKA_KATALOG || { fase: [], karya: [], video: [] };
  var ARTIKEL = window.RUMATIKA_ARTIKEL || [];
  var PRATINJAU = !!window.RUMATIKA_PRATINJAU;

  var JENIS = {
    "MPI": { kelas: "mpi", kamar: "Kamar Belajar", rute: "kamar-belajar" },
    "Gim": { kelas: "gim", kamar: "Kamar Main", rute: "kamar-main" },
    "Lab Maya": { kelas: "lab", kamar: "Laboratorium", rute: "laboratorium" }
  };
  var RUTE_JENIS = { "kamar-belajar": "MPI", "kamar-main": "Gim", "laboratorium": "Lab Maya" };

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fase(kode) { return K.fase.filter(function (f) { return f.kode === kode; })[0]; }
  function karya(id) { return K.karya.filter(function (k) { return k.id === id; })[0]; }
  function video(id) { return K.video.filter(function (v) { return v.id === id; })[0]; }
  function tersedia(k) { return !!(k && k.url); }
  /* Alamat berkas karya. Folder ("…/") dilengkapi index.html supaya tetap jalan
     saat index.html dibuka langsung dari laptop tanpa server. */
  /* Sampul cadangan untuk karya yang belum siap (url kosong) dan belum punya sampul. */
  var SAMPUL_SEGERA = "assets/img/segera-hadir.webp";
  function sampulKarya(k) { return k.sampul || (tersedia(k) ? "" : SAMPUL_SEGERA); }
  /* ---------- kontak & tautan berbagi ---------- */
  var KONTAK = K.kontak || {};
  function tautanWa(teks) {
    return "https://wa.me/" + (KONTAK.wa || "") + "?text=" + encodeURIComponent(teks);
  }
  /* Alamat halaman berbagi k/<id>/ — memunculkan sampul dan judul saat dikirim di WhatsApp. */
  function alamatBagikan(k) {
    try { return new URL("k/" + k.id + "/", location.href.split("#")[0]).href; }
    catch (err) { return location.href; }
  }
  function salinTeks(teks, pesanEl, berhasil) {
    function gagal() { pesanEl.textContent = "Salin manual: " + teks; }
    try {
      navigator.clipboard.writeText(teks).then(function () { pesanEl.textContent = berhasil; }, gagal);
    } catch (err) { gagal(); }
  }

  function alamat(k) { return /\/$/.test(k.url) ? k.url + "index.html" : k.url; }
  function jenisKelas(j) { return (JENIS[j] || JENIS["MPI"]).kelas; }

  /* ---------- statistik (diisi dari /api/statistik bila tersedia) ---------- */
  var STAT = null;
  function angka(n) { return Number(n || 0).toLocaleString("id-ID"); }
  function jumlahMain(id) { return STAT && STAT.main ? (STAT.main[id] || 0) : 0; }

  /* ---------- komponen ---------- */
  function perangkatAjar(k) { return Array.isArray(k.perangkatAjar) ? k.perangkatAjar.filter(function (b) { return b && b.berkas; }) : []; }

  /* Fitur unduh dimatikan: perangkat ajar tidak ditampilkan dan berkasnya tidak disajikan (lihat .assetsignore). */
  function blokPerangkatAjar(k) {
    var daftar = [];
    if (!daftar.length) return '';
    return '<section class="perangkat-ajar" aria-labelledby="judul-perangkat-ajar">' +
      '<h2 id="judul-perangkat-ajar">Perangkat Ajar Guru</h2>' +
      '<p class="kecil">Pendamping karya ini untuk dipakai di kelas. Diunduh terpisah, tidak perlu membuka karyanya.</p>' +
      '<ul class="berkas-daftar">' + daftar.map(function (b) {
        var nama = String(b.berkas).split("/").pop();
        return '<li><a class="berkas" href="' + esc(b.berkas) + '" download="' + esc(nama) + '">' +
          '<span class="berkas-format">' + esc(b.format || "") + '</span>' +
          '<span class="berkas-isi"><b>' + esc(b.nama) + '</b>' + (b.ket ? '<small>' + esc(b.ket) + '</small>' : '') + '</span>' +
          '<span class="berkas-unduh">Unduh' + (b.ukuran ? '<small>' + esc(b.ukuran) + '</small>' : '') + '</span></a></li>';
      }).join('') + '</ul></section>';
  }

  function kartuKarya(k) {
    var f = fase(k.fase);
    var j = jenisKelas(k.jenis);
    return '<a class="kartu" href="#karya-' + esc(k.id) + '">' +
      '<div class="sampul" data-jenis="' + j + '">' +
        '<span class="sampul-rumus">' + esc(k.simbol) + '</span>' +
        (sampulKarya(k) ? '<img class="sampul-gambar" src="' + esc(sampulKarya(k)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        (tersedia(k) ? '' : '<span class="label-segera">Segera hadir</span>') +
        (jumlahMain(k.id) ? '<span class="label-main">' + angka(jumlahMain(k.id)) + '× dimainkan</span>' : '') +
      '</div>' +
      '<div class="kartu-isi">' +
        '<div class="chip-baris"><span class="chip" data-jenis="' + j + '">' + esc(k.jenis) + '</span>' +
        '<span class="chip">Fase ' + esc(k.fase) + '</span>' +
        '</div>' +
        '<h3>' + esc(k.judul) + '</h3>' +
        '<p>' + esc(k.topik) + '</p>' +
        '<div class="kartu-kaki"><span>' + esc(k.durasi) + ' menit</span><span>' +
          esc(f ? f.jenjang + ' ' + f.kelas : '') + '</span></div>' +
      '</div></a>';
  }

  function idYoutube(url) {
    var m = /(?:shorts\/|youtu\.be\/|[?&]v=)([\w-]{11})/.exec(url || "");
    return m ? m[1] : "";
  }

  function kartuVideo(v) {
    var terkait = karya(v.karya);
    var tayang = v.status === "tayang";
    var yt = tayang ? idYoutube(v.url) : "";
    var isiLayar = '<span class="video-rumus">' + esc(v.simbol) + '</span>' +
      (yt ? '<img class="video-gambar" src="https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '<span class="video-putar" aria-hidden="true"></span>' +
      (v.detik ? '<span class="video-durasi">' + esc(v.detik) + ' dtk</span>' : '');
    var layar = yt
      ? '<button class="video-layar" type="button" data-putar="' + esc(v.id) + '" aria-label="Putar video ' + esc(v.judul) + '">' + isiLayar + '</button>'
      : '<div class="video-layar">' + isiLayar + '</div>';
    return '<article class="video">' + layar +
      '<div class="video-isi">' +
        '<div class="chip-baris"><span class="chip">Fase ' + esc(v.fase) + '</span>' +
          (tayang ? '' : '<span class="status-segera">Segera tayang</span>') + '</div>' +
        '<h3>' + esc(v.judul) + '</h3>' +
        '<p>' + esc(v.ringkas) + '</p>' +
        '<div class="video-tautan">' +
          (yt
            ? '<button class="tautan-tombol" type="button" data-putar="' + esc(v.id) + '">Putar video</button>'
            : '<a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + (tayang ? 'Tonton di YouTube' : 'Kanal @yunascp') + '</a>') +
          (terkait ? '<a href="#karya-' + esc(terkait.id) + '">Coba karyanya →</a>' : '') +
        '</div>' +
      '</div></article>';
  }

  /* Kartu artikel. Artikel adalah halaman biasa di artikel/<slug>/, bukan alamat #. */
  function kartuArtikel(a) {
    var k = karya(a.karya);
    var j = k ? jenisKelas(k.jenis) : "mpi";
    return '<a class="kartu" href="artikel/' + esc(a.slug) + '/">' +
      '<div class="sampul" data-jenis="' + j + '">' +
        '<span class="sampul-rumus">' + esc(a.simbol || a.judul) + '</span>' +
        (k && k.sampul ? '<img class="sampul-gambar" src="' + esc(k.sampul) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span class="label-segera">Artikel</span>' +
      '</div>' +
      '<div class="kartu-isi">' +
        '<div class="chip-baris"><span class="chip">' + esc(a.kategori) + '</span><span class="chip">Fase ' + esc(a.fase) + '</span></div>' +
        '<h3>' + esc(a.judul) + '</h3>' +
        '<p>' + esc(a.ringkasan) + '</p>' +
        '<div class="kartu-kaki"><span>' + esc(a.tanggalTampil) + '</span><span>' + esc(a.menit) + ' menit baca</span></div>' +
      '</div></a>';
  }

  function tombolPil(nilai, label, aktif, attr) {
    return '<button class="pil" type="button" ' + attr + '="' + esc(nilai) + '" aria-pressed="' + (aktif ? 'true' : 'false') + '">' + esc(label) + '</button>';
  }

  /* ---------- beranda ---------- */
  function renderBeranda() {
    $("#denah-ruang").innerHTML = K.fase.map(function (f) {
      var n = K.karya.filter(function (k) { return k.fase === f.kode; }).length;
      return '<a class="ruang' + (n ? '' : ' ruang-kosong') + '" href="#fase-' + f.kode.toLowerCase() + '">' +
        '<span class="ruang-label">Ruang</span>' +
        '<span class="ruang-huruf">' + esc(f.kode) + '</span>' +
        '<span class="ruang-kelas">' + esc(f.jenjang + ' ' + f.kelas) + '</span>' +
        '<span class="ruang-hitung">' + (n ? n + ' karya' : 'sedang ditata') + '</span></a>';
    }).join("");

    var siap = K.karya.filter(tersedia).length;
    $("#ringkas-angka").textContent =
      K.karya.length + " karya (" + siap + " siap dimainkan) · " + K.fase.length + " ruang fase · " + K.video.length + " video";

    $$("[data-hitung-jenis]").forEach(function (el) {
      var n = K.karya.filter(function (k) { return k.jenis === el.getAttribute("data-hitung-jenis"); }).length;
      el.textContent = n + " karya →";
    });

    $("#grid-baru").innerHTML = K.karya.slice(0, 4).map(kartuKarya).join("");

    var elStat = $("#statistik");
    if (elStat) {
      elStat.hidden = !STAT;
      if (STAT) {
        var teratas = K.karya.filter(function (k) { return jumlahMain(k.id) > 0; })
          .sort(function (a, b) { return jumlahMain(b.id) - jumlahMain(a.id); })[0];
        elStat.innerHTML = 'Dikunjungi <b>' + angka(STAT.total) + '</b> kali · <b>' + angka(STAT.hariIni) + '</b> hari ini' +
          (teratas ? ' · Paling sering dimainkan: <a href="#karya-' + esc(teratas.id) + '">' + esc(teratas.judul) + '</a>' : '');
      }
    }
    $("#grid-video-beranda").innerHTML = K.video.slice(0, 3).map(kartuVideo).join("");
    var bagianArtikel = $("#bagian-artikel");
    if (bagianArtikel) {
      bagianArtikel.hidden = !ARTIKEL.length;
      $("#grid-artikel-beranda").innerHTML = ARTIKEL.slice(0, 3).map(kartuArtikel).join("");
    }
  }

  /* ---------- semua karya ---------- */
  var saring = { fase: "Semua", jenis: "Semua", cari: "", urut: "terbaru" };

  function renderSemua() {
    var dariKamar = saring.jenis !== "Semua" && JENIS[saring.jenis];
    $("#semua-alis").textContent = dariKamar ? JENIS[saring.jenis].kamar : "Semua karya";
    $("#semua-judul").textContent = dariKamar ? "Karya " + saring.jenis : "Semua karya Rumatika";

    $("#saring-fase").innerHTML = '<span class="saring-label">Fase</span>' +
      ["Semua"].concat(K.fase.map(function (f) { return f.kode; })).map(function (k) {
        return tombolPil(k, k, saring.fase === k, "data-fase");
      }).join("");
    $("#saring-jenis").innerHTML = '<span class="saring-label">Jenis</span>' +
      ["Semua", "MPI", "Gim", "Lab Maya"].map(function (j) {
        return tombolPil(j, j, saring.jenis === j, "data-jenis-pil");
      }).join("");

    $("#saring-urut").innerHTML = STAT
      ? '<span class="saring-label">Urutkan</span>' +
        tombolPil("terbaru", "Terbaru", saring.urut === "terbaru", "data-urut") +
        tombolPil("terpopuler", "Terpopuler", saring.urut === "terpopuler", "data-urut")
      : "";

    var q = saring.cari.trim().toLowerCase();
    var hasil = K.karya.filter(function (k) {
      if (saring.fase !== "Semua" && k.fase !== saring.fase) return false;
      if (saring.jenis !== "Semua" && k.jenis !== saring.jenis) return false;
      if (q && (k.judul + " " + k.topik + " " + k.tujuan + " " + k.jenis).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    if (STAT && saring.urut === "terpopuler") {
      hasil = hasil.slice().sort(function (a, b) { return jumlahMain(b.id) - jumlahMain(a.id); });
    }
    $("#grid-semua").innerHTML = hasil.map(kartuKarya).join("");
    $("#kosong-semua").hidden = hasil.length > 0;
    $("#hasil-hitung").textContent = hasil.length + " dari " + K.karya.length + " karya";
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-fase]");
    if (b) { saring.fase = b.getAttribute("data-fase"); renderSemua(); return; }
    b = e.target.closest("[data-urut]");
    if (b) { saring.urut = b.getAttribute("data-urut"); renderSemua(); return; }
    b = e.target.closest("[data-jenis-pil]");
    if (b) { saring.jenis = b.getAttribute("data-jenis-pil"); renderSemua(); return; }
    b = e.target.closest("[data-fase-jenis]");
    if (b) { faseJenis = b.getAttribute("data-fase-jenis"); renderFase(faseAktif); return; }
    b = e.target.closest("[data-video-fase]");
    if (b) { videoFase = b.getAttribute("data-video-fase"); renderTeras(); return; }
    b = e.target.closest("[data-gulir]");
    if (b) {
      var target = document.getElementById(b.getAttribute("data-gulir"));
      if (target) target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: target.offsetHeight > innerHeight - 160 ? "start" : "center" });
    }
  });
  var cari = $("#cari-karya");
  if (cari) cari.addEventListener("input", function () { saring.cari = cari.value; renderSemua(); });

  /* ---------- ruang fase ---------- */
  var faseAktif = "A";
  var faseJenis = "Semua";

  function renderFase(kode) {
    faseAktif = kode;
    var f = fase(kode);
    var idx = K.fase.indexOf(f);
    $("#fase-huruf").textContent = f.kode;
    $("#fase-alis").textContent = "Ruang Fase " + f.kode;
    $("#fase-judul").textContent = f.jenjang + " " + f.kelas;
    $("#fase-lead").textContent = f.ringkas;
    var toko = (window.RUMATIKA_TOKO || {})[f.kode];
    var tautanToko = $("#fase-toko");
    if (tautanToko) {
      tautanToko.hidden = !toko;
      if (toko) { tautanToko.href = toko; tautanToko.textContent = "ABC".indexOf(f.kode) >= 0 ? "Worksheet Fase " + f.kode + " di Toko" : "Perangkat ajar Fase " + f.kode + " untuk guru"; }
    }

    var semua = K.karya.filter(function (k) { return k.fase === kode; });
    var ada = ["MPI", "Gim", "Lab Maya"].filter(function (j) {
      return semua.some(function (k) { return k.jenis === j; });
    });
    if (faseJenis !== "Semua" && ada.indexOf(faseJenis) === -1) faseJenis = "Semua";
    $("#fase-saring-jenis").innerHTML = semua.length && ada.length > 1
      ? ["Semua"].concat(ada).map(function (j) { return tombolPil(j, j, faseJenis === j, "data-fase-jenis"); }).join("")
      : "";

    var hasil = semua.filter(function (k) { return faseJenis === "Semua" || k.jenis === faseJenis; });
    $("#grid-fase").innerHTML = hasil.map(kartuKarya).join("");
    $("#kosong-fase").hidden = semua.length > 0;
    $("#kosong-fase-teks").textContent = "Karya pertama untuk Fase " + f.kode +
      " sedang disiapkan. Sementara itu, tonton video di Teras Trik.";

    var sebelum = K.fase[idx - 1], sesudah = K.fase[idx + 1];
    $("#fase-tetangga").innerHTML =
      (sebelum ? '<a href="#fase-' + sebelum.kode.toLowerCase() + '"><small>← Ruang sebelumnya</small>Fase ' + sebelum.kode + ' · ' + esc(sebelum.jenjang + ' ' + sebelum.kelas) + '</a>' : '') +
      (sesudah ? '<a class="kanan" href="#fase-' + sesudah.kode.toLowerCase() + '"><small>Ruang berikutnya →</small>Fase ' + sesudah.kode + ' · ' + esc(sesudah.jenjang + ' ' + sesudah.kelas) + '</a>' : '');
  }

  /* ---------- halaman karya ---------- */
  function renderKarya(k) {
    var f = fase(k.fase);
    var j = jenisKelas(k.jenis);
    var v = video(k.video);
    var siap = tersedia(k);

    var bingkai = siap
      ? '<div class="bingkai bingkai-segera bingkai-siap' + (k.sampul ? ' ada-sampul' : '') + '" id="bingkai-karya" data-jenis="' + j + '">' +
          (k.sampul ? '<img class="sampul-gambar" src="' + esc(k.sampul) + '" alt="" onerror="this.remove()">' : '') +
          '<span class="rumus">' + esc(k.simbol) + '</span>' +
          '<button class="tombol tombol-muat" type="button" id="tombol-muat">Muat di halaman ini' + (k.ukuran ? ' · ' + esc(k.ukuran) : '') + '</button>' +
          '<p>Karya dimuat setelah diklik, supaya kuota HP tidak terpakai sebelum siap.</p></div>' +
        (k.sampul ? '<p class="ket-muat">Klik gambar untuk memuat gim di halaman ini. Gim baru dimuat setelah diklik, supaya kuota HP tidak terpakai sebelum siap.</p>' : '')
      : '<div class="bingkai bingkai-segera ada-sampul-segera" data-jenis="' + j + '">' +
          '<img class="sampul-gambar" src="' + esc(sampulKarya(k)) + '" alt="Karya sedang dibangun" onerror="this.remove()">' +
          '<span class="rumus">' + esc(k.simbol) + '</span></div>' +
        '<p class="ket-muat">Karya ini sedang disiapkan untuk diunggah. Kartu dan halamannya sudah bisa dibagikan.</p>';

    var bagikan = alamatBagikan(k);
    var aksi = (siap
      ? '<a class="tombol tombol-utama" href="' + esc(alamat(k)) + '" id="tombol-mainkan">Mainkan</a>' +
        '<button class="tombol tombol-garis" type="button" id="tombol-proyektor">Mode Proyektor</button>'
      : '<span class="tombol tombol-utama" aria-disabled="true">Segera hadir</span>') +
      '<button class="tombol tombol-garis" type="button" id="tombol-qr">Tampilkan QR</button>';

    var kedua = [
      '<button class="tautan-tombol" type="button" id="tombol-salin">Salin tautan</button>',
      '<a href="https://wa.me/?text=' + encodeURIComponent(k.judul + " · " + k.jenis + " Fase " + k.fase + "\n" + bagikan) +
        '" target="_blank" rel="noopener">Bagikan ke WhatsApp</a>'
    ];
    if (v) {
      kedua.push(v.status === "tayang" && idYoutube(v.url)
        ? '<button class="tautan-tombol" type="button" data-putar="' + esc(v.id) + '">Tonton videonya</button>'
        : '<span class="kecil">Video segera tayang</span>');
    }

    var bacaan = ARTIKEL.filter(function (a) { return a.karya === k.id; })[0];
    if (bacaan) kedua.push('<a href="artikel/' + esc(bacaan.slug) + '/">Baca artikelnya</a>');

    var lain = K.karya.filter(function (x) { return x.fase === k.fase && x.id !== k.id; }).slice(0, 3);

    $("#karya-isi").innerHTML =
      '<nav class="remah" aria-label="Posisi halaman"><a href="#beranda">Beranda</a><span aria-hidden="true">/</span>' +
        '<a href="#fase-' + k.fase.toLowerCase() + '">Ruang Fase ' + esc(k.fase) + '</a><span aria-hidden="true">/</span>' +
        '<span>' + esc(k.judul) + '</span></nav>' +
      '<div class="karya-tata"><div class="karya-media">' + bingkai + '</div>' +
        '<div class="karya-info">' +
          '<div class="chip-baris"><span class="chip" data-jenis="' + j + '">' + esc((JENIS[k.jenis] || {}).kamar || k.jenis) + '</span>' +
            '<span class="chip">Fase ' + esc(k.fase) + '</span></div>' +
          '<h1>' + esc(k.judul) + '</h1>' +
          '<p class="tujuan">' + esc(k.tujuan) + '</p>' +
          '<dl class="meta">' +
            '<dt>Jenis</dt><dd>' + esc(k.jenis) + '</dd>' +
            '<dt>Fase</dt><dd>' + esc(k.fase + (f ? ' · ' + f.jenjang + ' ' + f.kelas : '')) + '</dd>' +
            '<dt>Topik</dt><dd>' + esc(k.topik) + '</dd>' +
            '<dt>Durasi</dt><dd>' + (typeof k.durasi === "number" ? '± ' : '') + esc(k.durasi) + ' menit</dd>' +
            '<dt>Perangkat</dt><dd>' + esc(k.perangkat) + '</dd>' +
            '<dt class="baris-main"' + (STAT && siap ? '' : ' hidden') + '>Dimainkan</dt>' +
            '<dd class="baris-main" id="karya-dimainkan"' + (STAT && siap ? '' : ' hidden') + '>' + angka(jumlahMain(k.id)) + ' kali</dd>' +
          '</dl>' +
          '<div class="karya-aksi">' + aksi + '</div>' +
          '<div class="karya-aksi-kedua">' + kedua.join('<span aria-hidden="true">·</span>') + '</div>' +
          '<p class="pesan-salin" id="pesan-salin" aria-live="polite"></p>' +
          blokPerangkatAjar(k) +
        '</div>' +
      '</div>' +
      (lain.length ? '<div class="karya-lain"><h2>Karya lain di Ruang Fase ' + esc(k.fase) + '</h2><div class="grid-kartu">' + lain.map(kartuKarya).join("") + '</div></div>' : '');

    if (siap) catatMain(k);

    function muat() {
      var el = $("#bingkai-karya");
      if (!el || $("iframe", el)) return el;
      el.className = "bingkai";
      var ket = $(".ket-muat");
      if (ket) ket.remove();
      el.innerHTML = '<iframe src="' + esc(alamat(k)) + '" title="' + esc(k.judul) + '" allow="fullscreen; autoplay; camera; microphone"></iframe>';
      return el;
    }

    var bingkaiMuat = $("#bingkai-karya.bingkai-siap");
    if (bingkaiMuat) bingkaiMuat.addEventListener("click", function () {
      muat();
    });

    var proyektor = $("#tombol-proyektor");
    if (proyektor) proyektor.addEventListener("click", function () {
      var el = muat();
      var minta = el && (el.requestFullscreen || el.webkitRequestFullscreen);
      if (!minta) { location.href = alamat(k); return; }
      try {
        var p = minta.call(el);
        if (p && p.catch) p.catch(function () { location.href = alamat(k); });
      } catch (err) { location.href = alamat(k); }
    });

    $("#tombol-salin").addEventListener("click", function () {
      salinTeks(bagikan, $("#pesan-salin"), "Tautan tersalin. Tempel di grup kelas; sampul karya ikut tampil di WhatsApp.");
    });
    $("#tombol-qr").addEventListener("click", function () { tampilkanQr(k.judul, bagikan); });
  }

  /* ---------- QR untuk kelas ---------- */
  var jendelaQr = $("#jendela-qr");
  function tampilkanQr(judul, url) {
    var kotak = $("#qr-kode");
    if (!jendelaQr || typeof window.qrcode !== "function") { kotak && (kotak.textContent = url); return; }
    var qr = window.qrcode(0, "M");
    qr.addData(url);
    qr.make();
    kotak.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true, alt: "Kode QR untuk " + judul });
    $("#qr-judul").textContent = judul;
    $("#qr-alamat").textContent = url.replace(/^https?:\/\//, "");
    if (jendelaQr.showModal) jendelaQr.showModal(); else jendelaQr.setAttribute("open", "");
  }
  if (jendelaQr) {
    $("#qr-tutup").addEventListener("click", function () { jendelaQr.close ? jendelaQr.close() : jendelaQr.removeAttribute("open"); });
    jendelaQr.addEventListener("click", function (e) { if (e.target === jendelaQr) jendelaQr.close(); });
  }

  /* ---------- halaman kontak & tombol WA melayang ---------- */
  var KEPERLUAN = {
    karya: { label: "Minta karya untuk sekolah", subjek: "Permintaan karya Rumatika" },
    kendala: { label: "Lapor kendala", subjek: "Laporan kendala Rumatika" },
    kolaborasi: { label: "Pelatihan dan kolaborasi", subjek: "Pelatihan dan kolaborasi Rumatika" }
  };
  function perbaruiKontak() {
    var pilih = $('input[name="keperluan"]:checked');
    var kep = KEPERLUAN[pilih ? pilih.value : "karya"];
    var pesan = $("#kontak-pesan").value.trim();
    var badan = window.RWA.susun("Halo " + (KONTAK.nama || "Pak Yunas"), $("#kontak-nama").value, $("#kontak-asal").value,
      "Keperluan: " + kep.label + "\n\n" + (pesan || "(tulis pesan di sini)"));
    $("#kirim-wa").href = tautanWa(badan);
    $("#kirim-email").href = "mailto:" + (KONTAK.email || "") +
      "?subject=" + encodeURIComponent(kep.subjek) + "&body=" + encodeURIComponent(badan);
  }
  var formKontak = $("#kontak-form");
  if (formKontak) {
    $("#kontak-wa-teks").textContent = KONTAK.waTampil || "";
    $("#kontak-email-teks").textContent = KONTAK.email || "";
    formKontak.addEventListener("input", perbaruiKontak);
    formKontak.addEventListener("change", perbaruiKontak);
    formKontak.addEventListener("submit", function (e) { e.preventDefault(); });
    formKontak.addEventListener("click", function (e) {
      if (e.target.closest("#kirim-wa, #kirim-email") &&
        !window.RWA.periksa($("#kontak-nama"), $("#kontak-asal"), $("#kontak-galat"))) e.preventDefault();
    });
    $("#salin-email").addEventListener("click", function () {
      salinTeks(KONTAK.email || "", $("#pesan-salin-email"), "Alamat email tersalin.");
    });
    perbaruiKontak();
  }

  var waMelayang = $("#wa-melayang");
  function perbaruiWaMelayang(nama, k) {
    if (!waMelayang) return;
    waMelayang.hidden = nama === "kontak" || !KONTAK.wa;
    var teks = k
      ? "Halo " + (KONTAK.nama || "Pak Yunas") + ", saya ingin bertanya tentang karya Rumatika \"" + k.judul + "\" (Fase " + k.fase + ").\n" + alamatBagikan(k)
      : "Halo " + (KONTAK.nama || "Pak Yunas") + ", saya mengunjungi Rumatika dan ingin bertanya: ";
    waMelayang.href = tautanWa(teks);
  }

  /* ---------- pemutar video di halaman ---------- */
  var pemutar = $("#pemutar");
  function putarVideo(v) {
    var yt = idYoutube(v.url);
    if (!pemutar || !yt) { window.open(v.url, "_blank", "noopener"); return; }
    var tegak = /\/shorts\//.test(v.url);
    var layar = $("#pemutar-layar");
    layar.className = "pemutar-layar" + (tegak ? " tegak" : "");
    layar.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt +
      '?autoplay=1&rel=0&playsinline=1" title="' + esc(v.judul) + '" ' +
      'allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    $("#pemutar-judul").textContent = v.judul;
    $("#pemutar-yt").href = v.url;
    var k = karya(v.karya), tk = $("#pemutar-karya");
    tk.hidden = !k;
    if (k) tk.href = "#karya-" + k.id;
    if (pemutar.showModal) pemutar.showModal(); else pemutar.setAttribute("open", "");
  }
  function tutupVideo() {
    if (!pemutar) return;
    if (pemutar.open && pemutar.close) pemutar.close(); else pemutar.removeAttribute("open");
  }
  if (pemutar) {
    pemutar.addEventListener("close", function () { $("#pemutar-layar").innerHTML = ""; });
    pemutar.addEventListener("click", function (e) { if (e.target === pemutar) tutupVideo(); });
    $("#pemutar-tutup").addEventListener("click", tutupVideo);
    $("#pemutar-karya").addEventListener("click", tutupVideo);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-putar]");
    if (b && video(b.getAttribute("data-putar"))) putarVideo(video(b.getAttribute("data-putar")));
  });

  /* ---------- teras trik ---------- */
  var videoFase = "Semua";
  function renderTeras() {
    var adaFase = K.fase.map(function (f) { return f.kode; }).filter(function (kode) {
      return K.video.some(function (v) { return v.fase === kode; });
    });
    $("#saring-video").innerHTML = '<span class="saring-label">Fase</span>' +
      ["Semua"].concat(adaFase).map(function (kode) { return tombolPil(kode, kode, videoFase === kode, "data-video-fase"); }).join("");
    var hasil = K.video.filter(function (v) { return videoFase === "Semua" || v.fase === videoFase; });
    $("#grid-video").innerHTML = hasil.map(kartuVideo).join("");
    $("#kosong-video").hidden = hasil.length > 0;
  }

  /* ---------- rute ---------- */
  var JUDUL_DASAR = "Rumatika";
  function tampil(nama, navAktif, judul) {
    $$("[data-view]").forEach(function (s) { s.hidden = s.getAttribute("data-view") !== nama; });
    $$("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === navAktif) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = judul ? judul + " · " + JUDUL_DASAR : JUDUL_DASAR;
    var m = /^karya-(.+)$/.exec(decodeURIComponent(location.hash.replace(/^#/, "")));
    perbaruiWaMelayang(nama, nama === "karya" && m ? karya(m[1]) : null);
  }

  function rute(awal) {
    var h = decodeURIComponent(location.hash.replace(/^#/, "")) || "beranda";
    var m;

    if (h === "semua-karya" || RUTE_JENIS[h]) {
      saring = { fase: "Semua", jenis: RUTE_JENIS[h] || "Semua", cari: "", urut: saring.urut || "terbaru" };
      if (cari) cari.value = "";
      renderSemua();
      tampil("semua-karya", "semua-karya", RUTE_JENIS[h] ? JENIS[RUTE_JENIS[h]].kamar : "Semua Karya");
    } else if ((m = /^fase-([a-f])$/.exec(h))) {
      faseJenis = "Semua";
      renderFase(m[1].toUpperCase());
      tampil("fase", "", "Ruang Fase " + m[1].toUpperCase());
    } else if ((m = /^karya-(.+)$/.exec(h)) && karya(m[1])) {
      renderKarya(karya(m[1]));
      tampil("karya", "", karya(m[1]).judul);
    } else if (h === "teras-trik") {
      renderTeras();
      tampil("teras-trik", "teras-trik", "Teras Trik");
    } else if (h === "panduan-guru") {
      tampil("panduan-guru", "panduan-guru", "Panduan Guru");
    } else if (h === "tentang") {
      tampil("tentang", "tentang", "Tentang");
    } else if (h === "kontak") {
      tampil("kontak", "kontak", "Kontak");
    } else {
      renderBeranda();
      tampil("beranda", "beranda", "");
    }
    if (!awal) window.scrollTo(0, 0);
  }

  /* ---------- penghitung kunjungan & permainan ---------- */
  var ADA_SERVER = /^https?:$/.test(location.protocol) && !PRATINJAU;
  function simpanSesi(kunci) { try { sessionStorage.setItem(kunci, "1"); } catch (e) { /* abaikan */ } }
  function adaSesi(kunci) { try { return sessionStorage.getItem(kunci) === "1"; } catch (e) { return false; } }

  /* Dihitung setiap kali halaman karya dibuka (tiap klik), meskipun belum dimainkan.
     Jeda 1 detik hanya mencegah satu klik terhitung dua kali. */
  var terakhirDicatat = {};
  function catatMain(k) {
    if (!ADA_SERVER || !k) return;
    var kini = Date.now();
    if (terakhirDicatat[k.id] && kini - terakhirDicatat[k.id] < 1000) return;
    terakhirDicatat[k.id] = kini;
    if (STAT && STAT.main) {
      STAT.main[k.id] = (STAT.main[k.id] || 0) + 1;
      var dd = $("#karya-dimainkan");
      if (dd) dd.textContent = angka(STAT.main[k.id]) + " kali";
    }
    var data = JSON.stringify({ id: k.id });
    var tampilkan = function (j) {
      if (!j || typeof j.jumlah !== "number") return;
      if (!STAT) STAT = { total: 0, hariIni: 0, main: {} };
      STAT.main = STAT.main || {};
      STAT.main[k.id] = Math.max(STAT.main[k.id] || 0, j.jumlah);
      segarkanStatistik();
    };
    try {
      fetch("/api/main", { method: "POST", body: data, keepalive: true, cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(tampilkan)
        .catch(function () {});
    } catch (e) {
      try { if (navigator.sendBeacon) navigator.sendBeacon("/api/main", data); } catch (e2) { /* abaikan */ }
    }
  }

  function segarkanStatistik() {
    var aktif = $("[data-view]:not([hidden])");
    var nama = aktif ? aktif.getAttribute("data-view") : "";
    if (nama === "beranda") renderBeranda();
    else if (nama === "semua-karya") renderSemua();
    else if (nama === "fase") renderFase(faseAktif);
    else if (nama === "karya") {
      var m = /^karya-(.+)$/.exec(decodeURIComponent(location.hash.replace(/^#/, "")));
      var k = m && karya(m[1]);
      var dd = $("#karya-dimainkan");
      if (k && dd && tersedia(k)) {
        dd.textContent = angka(jumlahMain(k.id)) + " kali";
        $$(".baris-main").forEach(function (el) { el.hidden = false; });
      }
    }
  }

  function muatStatistik() {
    if (!ADA_SERVER || !window.fetch) return;
    var sudah = adaSesi("rumatika-kunjungan");
    fetch(sudah ? "/api/statistik" : "/api/kunjungan", { method: sudah ? "GET" : "POST", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || typeof d.total !== "number") return;
        /* jangan menurunkan angka yang sudah diperbarui oleh catatMain sebelum statistik tiba */
        if (STAT && STAT.main && d.main) {
          Object.keys(STAT.main).forEach(function (id) { d.main[id] = Math.max(d.main[id] || 0, STAT.main[id]); });
        }
        STAT = d;
        if (!sudah) simpanSesi("rumatika-kunjungan");
        segarkanStatistik();
      })
      .catch(function () { /* statistik tidak tersedia: situs tetap berjalan tanpa angka */ });
  }

  /* ---------- jendela sambutan ----------
     Muncul sekali per pengunjung, hanya bila halaman pertama yang dibuka adalah beranda.
     Siswa yang datang lewat tautan karya tidak melihatnya. Ubah KUNCI_SAMBUTAN agar muncul lagi untuk semua. */
  var KUNCI_SAMBUTAN = "rumatika-sambutan-2";
  var sambutan = $("#sambutan");
  function sudahDisambut() { try { return localStorage.getItem(KUNCI_SAMBUTAN) === "1"; } catch (e) { return false; } }
  function tandaiDisambut() { try { localStorage.setItem(KUNCI_SAMBUTAN, "1"); } catch (e) { /* abaikan */ } }
  function tutupSambutan() {
    if (!sambutan) return;
    if (sambutan.open && sambutan.close) sambutan.close(); else sambutan.removeAttribute("open");
  }
  function bukaSambutan() {
    if (!sambutan || sudahDisambut()) return;
    var h = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (h && h !== "beranda") return;
    var wa = $("#sambutan-wa");
    if (KONTAK.wa) {
      wa.href = tautanWa("Assalamu'alaikum " + (KONTAK.nama || "Pak Yunas") + ", saya guru yang baru mengunjungi Rumatika. ");
    } else {
      wa.href = "#kontak"; wa.removeAttribute("target"); wa.textContent = "Hubungi Founder";
    }
    tandaiDisambut();
    if (sambutan.showModal) sambutan.showModal(); else sambutan.setAttribute("open", "");
    $("#sambutan-mulai").focus();
  }
  if (sambutan) {
    $("#sambutan-tutup").addEventListener("click", tutupSambutan);
    $("#sambutan-mulai").addEventListener("click", function () { tutupSambutan(); bukaTur(); });
    $("#sambutan-wa").addEventListener("click", tutupSambutan);
    sambutan.addEventListener("click", function (e) { if (e.target === sambutan) tutupSambutan(); });
  }

  /* ---------- tur pengenalan ----------
     Lima slide yang bisa digeser. Gambar baru dimuat saat tur dibuka, diambil dari katalog. */
  var tur = $("#tur"), turRel = $("#tur-rel"), turAktif = 0, turKunci = 0, turSiap = false;
  var turSlide = tur ? $$(".tur-slide", tur) : [];

  function gambarTur(k) { return k ? '<img src="' + esc(k.sampul) + '" alt="">' : ''; }
  function siapkanTur() {
    if (turSiap) return;
    turSiap = true;
    function contoh(jenis) {
      return K.karya.filter(function (k) { return k.jenis === jenis && tersedia(k) && k.sampul; })[0];
    }
    $("#tur-kamar").innerHTML = ["MPI", "Gim", "Lab Maya"].map(function (j) {
      return '<a href="#' + JENIS[j].rute + '" data-tutup-tur>' + gambarTur(contoh(j)) +
        '<b>' + esc(JENIS[j].kamar) + '</b><span>' + esc(j) + '</span></a>';
    }).join("");
    var gim = contoh("Gim");
    $("#tur-layar").innerHTML = gambarTur(gim);
    $("#tur-hp").innerHTML = gambarTur(gim);
    if (gim && typeof window.qrcode === "function") {
      var qr = window.qrcode(0, "M");
      qr.addData(alamatBagikan(gim));
      qr.make();
      $("#tur-qr").innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
    }
    $("#tur-denah").innerHTML = K.fase.map(function (f) {
      var n = K.karya.filter(function (k) { return k.fase === f.kode; }).length;
      return '<a href="#fase-' + f.kode.toLowerCase() + '" data-tutup-tur><i>' + esc(f.kode) + '</i><b>' +
        esc(f.jenjang) + ' <span class="tur-kelas">' + esc(f.kelas) + '</span></b><span>' + (n ? n + " karya" : "sedang ditata") + '</span></a>';
    }).join("");
    $("#tur-titik").innerHTML = turSlide.map(function (s, i) {
      return '<button type="button" data-tur-ke="' + i + '" aria-label="Ke slide ' + (i + 1) + '"></button>';
    }).join("");
  }
  function tandaiTur(i) {
    turAktif = i;
    turSlide.forEach(function (s, n) { s.inert = n !== i; s.classList.toggle("aktif", n === i); });
    $$("#tur-titik button").forEach(function (b, n) {
      if (n === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $("#tur-langkah").textContent = (i + 1) + " dari " + turSlide.length;
    $("#tur-kembali").style.visibility = i ? "" : "hidden";
    $("#tur-lewati").style.visibility = i === turSlide.length - 1 ? "hidden" : "";
    $("#tur-lanjut").textContent = i === turSlide.length - 1 ? "Selesai" : "Lanjut";
  }
  function keTur(i, langsung) {
    i = Math.max(0, Math.min(turSlide.length - 1, i));
    turKunci = Date.now() + (langsung ? 0 : 600);
    var tenang = langsung || matchMedia("(prefers-reduced-motion: reduce)").matches;
    tandaiTur(i);
    turRel.scrollTo({ left: i * turRel.clientWidth, behavior: tenang ? "auto" : "smooth" });
  }
  function bukaTur() {
    if (!tur || tur.open) return;
    siapkanTur();
    if (tur.showModal) tur.showModal(); else tur.setAttribute("open", "");
    keTur(0, true);
    $("#tur-lanjut").focus();
  }
  function tutupTur() {
    if (tur.open && tur.close) tur.close(); else tur.removeAttribute("open");
  }
  if (tur) {
    $("#tur-lewati").addEventListener("click", tutupTur);
    $("#tur-kembali").addEventListener("click", function () { keTur(turAktif - 1); });
    $("#tur-lanjut").addEventListener("click", function () {
      if (turAktif === turSlide.length - 1) tutupTur(); else keTur(turAktif + 1);
    });
    tur.addEventListener("click", function (e) {
      var t = e.target.closest("[data-tur-ke]");
      if (t) keTur(+t.getAttribute("data-tur-ke"));
      else if (e.target === tur || e.target.closest("[data-tutup-tur]")) tutupTur();
    });
    tur.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); keTur(turAktif + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); keTur(turAktif - 1); }
    });
    turRel.addEventListener("scroll", function () {
      if (Date.now() < turKunci || !turRel.clientWidth) return;
      var i = Math.round(turRel.scrollLeft / turRel.clientWidth);
      if (i !== turAktif) tandaiTur(i);
    }, { passive: true });
    window.addEventListener("resize", function () { if (tur.open) keTur(turAktif, true); });
    document.addEventListener("click", function (e) { if (e.target.closest("[data-buka-tur]")) bukaTur(); });
  }

  /* ---------- iklan Toko ----------
     Permintaan pemilik (27 Desember 2026): tampil setiap kali orang masuk Rumatika, yaitu sekali per sesi browser
     saat beranda terbuka. Menunggu intro, sambutan, dan tur selesai. Isinya dari data/toko.js (alat/toko.py).
     Tidak tampil di halaman karya, di dalam gim, di Mode Kelas, dan di TKA Bisa!. */
  var iklan = $("#iklan"), IKLAN = window.RUMATIKA_IKLAN || [];
  function bukaIklan() {
    var h = location.hash.replace(/^#/, "");
    if (!iklan || !iklan.showModal || !IKLAN.length || PRATINJAU || (h && h !== "beranda") || adaSesi("rumatika-iklan")) return;
    if (document.documentElement.classList.contains("intro-on") || $("dialog[open]")) return;
    simpanSesi("rumatika-iklan");
    $("#iklan-pilihan").innerHTML = IKLAN.map(function (x) {
      return '<a href="toko/?dari=iklan#' + esc(x.ke) + '"><span class="iklan-sampul">' + x.sampul.map(function (s) { return '<img src="' + esc(s) + '" alt="">'; }).join("") +
        '</span><span class="iklan-teks"><small>' + esc(x.untuk) + "</small><b>" + esc(x.judul) + "</b><span>" + esc(x.isi) + "</span><strong>" + esc(x.harga) + "</strong></span></a>";
    }).join("");
    iklan.showModal();
    $(".sambutan-tutup", iklan).focus();   /* di atas, supaya layar pendek tidak tergulir */
  }
  function nantiIklan() { setTimeout(bukaIklan, 500); }
  if (iklan) {
    iklan.addEventListener("click", function (e) { if (e.target === iklan || e.target.closest("[data-tutup-iklan], a")) iklan.close(); });
    [sambutan, tur].forEach(function (d) { if (d) d.addEventListener("close", nantiIklan); });
    window.addEventListener("hashchange", nantiIklan);
  }

  /* ---------- intro motion graphic ----------
     Kelas intro-on dipasang oleh skrip kecil di <head> (setiap kali beranda dibuka langsung).
     Sambutan baru dibuka setelah intro selesai. */
  function jalankanIntro(lanjut) {
    var akar = document.documentElement, el = $("#intro");
    if (!el || !akar.classList.contains("intro-on")) { lanjut(); return; }
    var wadah = $("#intro-simbol"), SIMBOL = ["π", "√", "Σ", "÷", "×", "+", "−", "=", "%", "∞", "½", "x²", "△", "∠", "≤", "y"];
    for (var i = 0; i < 18; i++) {
      var sp = document.createElement("span");
      sp.textContent = SIMBOL[i % SIMBOL.length];
      if (i % 5 === 0) sp.className = "kuning";
      sp.style.cssText = "left:" + (4 + Math.random() * 92).toFixed(1) + "%;--u:" + (18 + Math.random() * 30).toFixed(0) + "px;--t:" +
        (Math.random() * 1.6).toFixed(2) + "s;--d:" + (2.4 + Math.random() * 1.4).toFixed(2) + "s;--o:" + (.25 + Math.random() * .45).toFixed(2) +
        ";--r0:" + (Math.random() * 40 - 20).toFixed(0) + "deg;--r1:" + (Math.random() * 80 - 40).toFixed(0) + "deg;--y:-" + (55 + Math.random() * 40).toFixed(0) + "vh";
      wadah.appendChild(sp);
    }
    var beres = false;
    function tutup(cepat) {
      if (beres) return; beres = true;
      if (cepat) el.classList.add("selesai");
      setTimeout(function () { akar.classList.remove("intro-on"); el.parentNode && el.parentNode.removeChild(el); lanjut(); }, cepat ? 560 : 0);
    }
    el.addEventListener("animationend", function (e) { if (e.target === el) tutup(false); });
    $("#intro-lewati").addEventListener("click", function () { tutup(true); });
    el.addEventListener("click", function (e) { if (e.target !== $("#intro-lewati")) tutup(true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") tutup(true); });
    setTimeout(function () { tutup(false); }, 6000); /* jaga-jaga bila animationend tidak terpanggil */
  }

  window.addEventListener("hashchange", function () { rute(false); });
  rute(true);
  muatStatistik();
  jalankanIntro(function () { setTimeout(function () { bukaSambutan(); nantiIklan(); }, 350); });
})();
