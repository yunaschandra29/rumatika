/* RUMATIKA — Balap Kelas, gim pembuka di Mode Kelas.
   RBALON.tab: isi tab Pembuka di halaman guru; RBALON.panggung: layar kelas (standar gim Rumatika: sampul, pemuatan, menu, main, podium; terkunci 16:9); RBALON.murid: layar gawai.
   Aturan nilai dan soal ada di worker/balon.js dan worker/balon-soal.js. */
window.RBALON = (function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, JAUH = 2400, HURUF = "ABCD", TAMPIL = 12, TERDEPAN = 10;
  var WARNA = ["#FFD240", "#E4572E", "#FFFFFF", "#D6336C", "#7FE0C3", "#8E5BE8", "#F28C28", "#57B846"];
  var ARENA = { karung: "Balap karung", mobil: "Balap mobil", balon: "Balap balon" };
  var tenang = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function m(x) { return String(x).replace(/\B(?=(\d{3})+$)/g, ".") + "\u00a0m"; }

  function nomorDi(x, y, r, label) { return label === "" ? "" : '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="#0F1E45" stroke-width="1.5"/><text x="' + x + '" y="' + (y + r * .46) + '" text-anchor="middle" font-size="' + r * 1.3 + '" font-weight="800" fill="#0F1E45">' + esc(label) + "</text>"; }
  /* semua pembalap menghadap ke kanan */
  var RUPA = {
    balon: function (w, n) {
      return '<svg viewBox="0 0 64 92" aria-hidden="true"><path d="M27 66 26 77M37 66l1 11" stroke="#0F1E45" stroke-width="1.6"/><path d="M32 2c18 0 29 13 29 29 0 15-14 27-21 35H24C17 58 3 46 3 31 3 15 14 2 32 2Z" fill="' + w + '" stroke="#0F1E45" stroke-width="2"/><path d="M32 2c9 8 12 20 12 30 0 14-5 26-8 34h-8c-3-8-8-20-8-34 0-10 3-22 12-30Z" fill="#0F1E45" opacity=".16"/><rect x="24" y="76" width="16" height="12" rx="3" fill="#9A6434" stroke="#0F1E45" stroke-width="2"/>' + nomorDi(32, 30, 15, n) + "</svg>";
    },
    mobil: function (w, n) {
      return '<svg viewBox="0 0 100 62" aria-hidden="true"><path d="M4 46V34c0-5 3-8 8-9l16-3 10-13c2-3 5-4 9-4h14c4 0 7 1 10 4l11 13 9 2c4 1 6 4 6 8v14Z" fill="' + w + '" stroke="#0F1E45" stroke-width="2.4" stroke-linejoin="round"/><path d="M36 22 44 12h8v10ZM57 12h6c2 0 4 1 5 2l7 8H57Z" fill="#CFE6FF" stroke="#0F1E45" stroke-width="2"/><path d="M1 28h13v-6H3Z" fill="#0F1E45"/><rect x="90" y="30" width="7" height="6" rx="2" fill="#FFF3B0" stroke="#0F1E45" stroke-width="1.5"/>' + nomorDi(50, 37, 11, n) +
        [24, 76].map(function (x) { return '<g class="b-roda"><circle cx="' + x + '" cy="48" r="11" fill="#1B2440" stroke="#0F1E45" stroke-width="2"/><circle cx="' + x + '" cy="48" r="5" fill="#D5DFF2"/><path d="M' + (x - 5) + " 48h10M" + x + ' 43v10" stroke="#1B2440" stroke-width="1.8"/></g>'; }).join("") + "</svg>";
    },
    karung: function (w, n) {
      return '<svg viewBox="0 0 66 88" aria-hidden="true"><path d="M20 34c2-8 9-10 14-10s11 3 13 10l1 8H19Z" fill="#fff" stroke="#0F1E45" stroke-width="2"/><path d="M12 40c12-5 30-5 43 0l3 38c-1 5-8 7-25 7S9 83 8 78Z" fill="' + w + '" stroke="#0F1E45" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 45c13-5 29-5 43 0" fill="none" stroke="#0F1E45" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M22 31c-6 4-8 8-7 13M46 31c5 4 7 8 6 13" fill="none" stroke="#0F1E45" stroke-width="8" stroke-linecap="round"/><path d="M22 31c-6 4-8 8-7 13M46 31c5 4 7 8 6 13" fill="none" stroke="#C98A5B" stroke-width="5" stroke-linecap="round"/><circle cx="35" cy="15" r="12" fill="#C98A5B" stroke="#0F1E45" stroke-width="2"/><path d="M23 13C22 5 28 1 35 1s13 4 12 10c-5 0-8-1-11-3-3 3-8 5-13 5Z" fill="#241A17"/><path d="M23.200 12.500c8 .5 16-.5 23.600-2.500" stroke="#E03131" stroke-width="3.500" fill="none"/><path d="M41 15v2M34 16v2" stroke="#0F1E45" stroke-width="2.400" stroke-linecap="round"/><path d="M34 21c3 2 6 1.500 8-1" fill="none" stroke="#0F1E45" stroke-width="1.800" stroke-linecap="round"/>' + nomorDi(33, 63, 13, n) + "</svg>";
    }
  };
  function rupa(arena, nomor) { return RUPA[arena](WARNA[(nomor - 1) % 8], nomor); }

  /* ---------- suara, hanya di layar kelas ---------- */
  var ac, bisu = false;
  function nada(f, mulai, lama, jenis) {
    if (bisu) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + mulai;
      o.type = jenis || "triangle"; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + lama);
      o.start(t); o.stop(t + lama + .05);
    } catch (e) { /* tanpa suara */ }
  }
  var SUARA = {
    gabung: function () { nada(660, 0, .16); },
    buka: function () { nada(392, 0, .18); nada(587, .13, .3); },
    detik: function () { nada(880, 0, .07, "square"); },
    maju: function () { nada(440, 0, .12, "sine"); nada(660, .09, .16, "sine"); },
    bahas: function () { nada(587, 0, .16); nada(784, .13, .32); },
    juara: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { nada(f, i * .15, i === 5 ? .9 : .26); }); }
  };

  /* musik latar: koleksi yang sama dengan gim Rumatika lain */
  var MUSIK = { nyala: true, el: null, jenis: "" };
  function musik(jenis) {
    if (jenis !== undefined && jenis !== MUSIK.jenis) {
      if (MUSIK.el) MUSIK.el.pause();
      MUSIK.jenis = jenis; MUSIK.el = jenis ? new Audio(RBALON.audio + "balap-" + jenis + ".mp3") : null;
      if (MUSIK.el) { MUSIK.el.loop = true; MUSIK.el.volume = jenis === "laju" ? .32 : .28; }
    }
    if (!MUSIK.el) return;
    if (MUSIK.nyala && !document.hidden) { var p = MUSIK.el.play(); if (p) p.catch(function () { /* menunggu sentuhan pertama */ }); } else MUSIK.el.pause();
  }
  document.addEventListener("visibilitychange", function () { if (MUSIK.el) musik(); });

  /* hitungan mundur bersama; sisa dihitung dari jawaban server supaya jam gawai yang salah tidak berpengaruh */
  function jam() {
    var habis = 0, lama = 1;
    return { pasang: function (d) { habis = performance.now() + d.sisa; lama = d.durasi * 1000; }, sisa: function () { return habis - performance.now(); }, bagian: function () { return Math.max(0, Math.min(1, (habis - performance.now()) / lama)); } };
  }
  var tabelNilai = '<table class="b-nilai"><thead><tr><td></td><th>Benar</th><th>Keliru</th></tr></thead><tbody><tr><th>Yakin</th><td>maju&nbsp;400&nbsp;m</td><td>diam di tempat</td></tr><tr><th>Masih ragu</th><td>maju&nbsp;300&nbsp;m</td><td>maju&nbsp;100&nbsp;m</td></tr></tbody></table>';
  function unit(s) { return s.mode === "kelompok" ? "kelompok" : "murid"; }

  /* ==================== guru: tab Pembuka ==================== */
  /* x: { kelas: {id, nama, kode, mode}, kelompok(): banyak kelompok yang sudah dibagi, segar(): muat ulang data kelas } */
  function dasar(x) { return "kelas/" + x.kelas.id + "/balon"; }
  function pemandangan() { return '<span class="b-hias b-h1">' + rupa("balon", 3) + '</span><span class="b-hias b-h2">' + rupa("karung", 1) + '</span><span class="b-hias b-h3">' + rupa("mobil", 2) + "</span>"; }
  function daftarRekap(R) {
    return R.map(function (r) { return '<div class="k-baris-data"><span><b>' + esc(r.judul) + '</b><br><span class="kecil">' + new Date(r.dibuat).toLocaleDateString("id-ID", { day: "numeric", month: "long" }) + " · " + (r.mode === "kelompok" ? "kelompok" : "mandiri") + " · rata-rata " + m(r.rata || 0) + '</span></span><button type="button" class="tombol tombol-garis" data-b="rekap" data-id="' + r.id + '">Lihat kekeliruan</button></div>'; }).join("");
  }
  function tuntas(d) { return d.riwayat.filter(function (r) { return r.tahap === "selesai"; }); }
  function tab(el, x) {
    el.innerHTML = '<p class="kecil" role="status">Memuat…</p>';
    return RK.api("GET", dasar(x)).then(function (d) {
      if (!el.isConnected) return;
      var R = tuntas(d);
      el.innerHTML = '<div class="b-pintu"><button type="button" class="b-mini" data-b="buka" aria-label="Buka gim Balap Kelas">' + pemandangan() + '<strong>Balap Kelas</strong></button><div class="k-tumpuk"><h2>Gim pembuka kelas</h2><p>Lima soal, sekitar 5 menit. Murid menjawab dari gawai, sedangkan layar kelas menampilkan soal dan laju balapannya.</p><div><button type="button" class="tombol tombol-utama" data-b="buka">Buka gim</button></div><p class="kecil">Paling nyaman di laptop, proyektor, atau panel interaktif.</p></div></div>' +
        (R.length ? '<section class="k-seksi"><h2>Balapan sebelumnya</h2><div>' + daftarRekap(R) + "</div></section>" : "");
      el.onclick = function (e) {
        var b = e.target.closest("[data-b]"); if (!b) return;
        if (b.dataset.b === "buka") { layarPenuh(); panggung(x, d, el); }
        if (b.dataset.b === "rekap") bukaRekap(x, b.dataset.id, el);
      };
    }, function (e) { if (el.isConnected) el.innerHTML = '<div class="k-kosong"><p>' + esc(e.message) + "</p></div>"; });
  }
  function bukaRekap(x, id, el) { RK.api("GET", dasar(x) + "/" + id).then(function (s) { rekap(x, s, el); }, function (err) { RK.kabar(err.message); }); }
  function layarPenuh() {
    var h = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen().catch(function () { /* abaikan */ });
    else if (h.requestFullscreen) h.requestFullscreen().catch(function () { /* tetap bisa dipakai */ });
  }
  function rekap(x, s, el) {
    var d = RK.dialog("<div><h2>" + esc(s.judul) + '</h2><p class="kecil">Rata-rata ' + m(s.rata || 0) + " · " + s.ikut.length + " " + unit(s) + " ikut</p></div>" + s.rekap.map(function (q, i) {
      var n = q.sebar.reduce(function (a, b) { return a + b; }, 0);
      return '<div class="b-rekap"><p><b>' + (i + 1) + ". " + esc(q.t) + '</b></p><p class="kecil">Jawaban: ' + esc(q.o[q.k]) + " · benar " + q.sebar[q.k] + " dari " + n + (q.yakinKeliru ? " · yakin tetapi keliru " + q.yakinKeliru : "") + "</p>" + (q.utama >= 0 ? '<p class="kecil"><b>' + esc(q.o[q.utama]) + "</b> dipilih " + q.sebar[q.utama] + ". " + esc(q.s[q.utama]) + "</p>" : "") + "</div>";
    }).join("") + '<div class="k-baris"><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>' + (el ? '<button type="button" class="tombol tombol-garis k-bahaya" data-hapus>Hapus</button>' : "") + "</div>", "b-dlg");
    d.scrollTop = 0;
    if (el) $("[data-hapus]", d).onclick = function () { d.close(); RK.yakin("Hapus rekap ini?", "Jawaban " + unit(s) + " pada permainan ini ikut terhapus.", "Ya, hapus", function () { return RK.api("DELETE", dasar(x) + "/" + s.id).then(function () { return tab(el, x); }); }); };
  }

  /* ==================== guru: layar kelas ==================== */
  var JEDA_BAHAS = 7000; // ms sebelum soal berikutnya dibuka sendiri
  var FAKTA = ["Balap karung adalah lomba khas 17 Agustus.", "Dua bilangan negatif yang dikalikan menghasilkan bilangan positif.", "Jujur bahwa masih ragu lebih untung daripada asal menebak.", "Segitiga bersisi 3, 4, dan 5 pasti siku-siku.", "Balon udara naik karena udara panas lebih ringan daripada udara dingin."];
  var JENJANG = { SD: ["IV", "V", "VI"], SMP: ["VII", "VIII", "IX"], SMA: ["X", "XI", "XII"] };
  function panggung(x, d, tabEl) {
    var s = null, kel = false, J = jam(), tutup = false, sibuk = false, narik = false, urut = 0, tanda = "", detikLalu = 0, lengkap = 0, lanjut = 0, tahan = false, mundur = false, P1 = {}, lama = {}, banyakIkut = -1, layarKini = "", kunciSimpan = "rumatika:balon:" + x.kelas.id, pilihan = { topik: { SD: "4-1", "SMA/SMK": "10-1" }[x.jenjang] || "7-1", durasi: 45, mode: x.kelas.mode, arena: "karung" };
    try { Object.assign(pilihan, JSON.parse(localStorage.getItem(kunciSimpan) || "{}")); } catch (e) { /* abaikan */ }
    var pg = document.createElement("div");
    pg.className = "b-pg"; pg.setAttribute("role", "dialog"); pg.setAttribute("aria-label", "Balap Kelas");
    pg.innerHTML = '<div class="b-st"><div class="b-atas"><span class="b-ket"></span><i></i><button type="button" data-p="musik">Musik</button><button type="button" data-p="suara">Suara</button><button type="button" data-p="penuh">Layar penuh</button><button type="button" data-p="kembali">Keluar</button></div><div class="b-layar"></div>' +
      '<div class="b-arena" hidden><div class="b-lintasan" role="img" aria-label="Laju balapan"><div class="b-finis"></div></div><p class="b-sisa"></p></div></div><p class="b-putar">Putar gawai ke posisi mendatar supaya balapannya terlihat jelas.</p>';
    document.body.appendChild(pg); document.documentElement.style.overflow = "hidden";
    var st = $(".b-st", pg), isi = $(".b-layar", pg), arena = $(".b-arena", pg), lintas = $(".b-lintasan", pg), ket = $(".b-ket", pg);

    function tombol(aksi, teks, kelas) { return '<button type="button" class="b-btn ' + (kelas || "") + '" data-p="' + aksi + '">' + teks + "</button>"; }
    function layar(nama, html, judul) {
      layarKini = nama; st.dataset.layar = nama; isi.innerHTML = html; ket.textContent = judul || "";
      arena.hidden = ["lobi", "soal", "hasil", "finis"].indexOf(nama) < 0;
      $('[data-p="kembali"]', pg).textContent = ["panduan", "tentang", "rekap"].indexOf(nama) >= 0 ? "Kembali" : "Keluar";
    }
    function nomor(a) { return kel ? a.nomor - 100 : a.nomor; }
    function sebut(a) { return (kel ? "Kelompok " : "No. ") + nomor(a); }

    /* ---------- sebelum balapan ---------- */
    function sampul() {
      musik("menu");
      layar("sampul", pemandangan() + '<div class="b-judul"><h1>Balap Kelas</h1><p class="b-pita">Jawab, melaju, jadi yang terdepan</p></div><div class="b-mulai">' + tombol("mulai", "Mulai") + '</div><p class="b-lencana">Gim Pembuka Kelas · Matematika Kelas IV–XII · SD, SMP, dan SMA</p>');
    }
    function muat() {
      layar("muat", '<div class="b-muat"><span>' + rupa("mobil", 2) + '</span><p class="b-kertas-kecil">' + FAKTA[Math.floor(Math.random() * FAKTA.length)] + '</p><div class="b-bar"><i></i></div></div>');
      setTimeout(function () { if (!tutup && layarKini === "muat") menu(); }, tenang ? 500 : 2400);
    }
    function kelasTopik() { return (d.topik.find(function (t) { return t.id === pilihan.topik; }) || {}).kelas; }
    function menu() {
      musik("menu");
      var jalan = d.riwayat.find(function (r) { return r.tahap !== "selesai"; });
      function pil(nama, nilai, teks) { return '<label class="b-pil"><input type="radio" name="' + nama + '" value="' + nilai + '"' + (nilai === pilihan[nama] ? " checked" : "") + "><span>" + teks + "</span></label>"; }
      layar("menu", '<form class="b-menu"><h2 class="b-tajuk">Pilih balapanmu</h2><div class="b-tiga">' + Object.keys(ARENA).map(function (a, i) { return pil("arena", a, '<i class="b-contoh b-a-' + a + '">' + rupa(a, i + 1) + "</i><b>" + ARENA[a] + "</b>"); }).join("") + '</div><div class="b-paper b-atur"><fieldset><legend>Cara main</legend><div class="b-dua">' + pil("mode", "sendiri", "Mandiri") + pil("mode", "kelompok", "Kelompok") + "</div></fieldset>" +
        '<div class="b-materi"><div><label for="b-jenjang">Jenjang</label><select id="b-jenjang">' + Object.keys(JENJANG).map(function (j) { return "<option" + (JENJANG[j].indexOf(kelasTopik()) >= 0 ? " selected" : "") + ">" + j + "</option>"; }).join("") + '</select></div><div><label for="b-topik">Materi</label><select id="b-topik"></select></div></div><div><label for="b-durasi">Waktu per soal</label><select id="b-durasi">' + [30, 45, 60, 90].map(function (n) { return '<option value="' + n + '"' + (n === pilihan.durasi ? " selected" : "") + ">" + n + " detik</option>"; }).join("") + '</select></div><button type="submit" class="b-btn b-hijau">Siapkan</button><p class="b-catat"></p></div></form>' +
        '<div class="b-bawah">' + (jalan ? tombol("lanjut", "Lanjutkan balapan", "b-kuning") : "") + tombol("panduan", "Panduan", "b-biru") + (tuntas(d).length ? tombol("rekap", "Rekap", "b-biru") : "") + tombol("tentang", "Tentang", "b-biru") + "</div>", "Balap Kelas · " + x.kelas.nama);
      var f = $("form", isi);
      function isiTopik() {
        $("#b-topik", f).innerHTML = JENJANG[$("#b-jenjang", f).value].map(function (k) { return '<optgroup label="Kelas ' + k + '">' + d.topik.filter(function (t) { return t.kelas === k; }).map(function (t) { return '<option value="' + t.id + '"' + (t.id === pilihan.topik ? " selected" : "") + ">" + esc(t.judul) + "</option>"; }).join("") + "</optgroup>"; }).join("");
      }
      isiTopik(); $("#b-jenjang", f).onchange = isiTopik;
      function ambil() { pilihan = { topik: $("#b-topik", f).value, durasi: +$("#b-durasi", f).value, mode: f.elements.mode.value, arena: f.elements.arena.value }; cekMenu(); }
      f.onchange = ambil; cekMenu();
      f.onsubmit = function (e) {
        e.preventDefault(); ambil();
        try { localStorage.setItem(kunciSimpan, JSON.stringify(pilihan)); } catch (err) { /* abaikan */ }
        var b = $("button[type=submit]", f); b.disabled = true;
        RK.api("POST", dasar(x), pilihan).then(pakai, function (err) { b.disabled = false; RK.kabar(err.message); });
      };
    }
    function cekMenu() {
      var c = $(".b-catat", isi); if (!c) return;
      var kurang = pilihan.mode === "kelompok" && !x.kelompok(), t = kurang ? "kurang" : pilihan.mode;
      if (c.dataset.t === t) return; c.dataset.t = t;
      $("button[type=submit]", isi).disabled = kurang;
      c.innerHTML = kurang ? 'Kelompok belum dibagi. <button type="button" class="b-btn b-kuning" data-a="atur">Bagi kelompok</button>' : pilihan.mode === "kelompok" ? "Satu gawai per kelompok. " + x.kelompok() + " kelompok sudah dibagi." : "Satu gawai per murid, masuk dengan nomor absen.";
    }
    function pakai(b) { s = null; tanda = ""; P1 = {}; lama = {}; banyakIkut = -1; lintas.querySelectorAll(".b-lajur").forEach(function (l) { l.remove(); }); kel = b.mode === "kelompok"; arena.className = "b-arena b-a-" + b.arena; gambar(b); }
    function panduan() {
      layar("panduan", '<div class="b-paper b-hal b-kolom"><div><h2>Tujuan Pembelajaran</h2><ul><li>Mengingat kembali materi pertemuan lalu atau prasyarat materi hari ini.</li><li>Mengenali bagian yang sudah dikuasai dan yang masih meragukan.</li><li>Menemukan kekeliruan yang perlu dibahas sebelum masuk materi baru.</li></ul><h2>Materi</h2><p>56 bab: SD Kelas IV–VI, SMP Kelas VII–IX, dan SMA Kelas X–XII, atau campuran per kelas. Bab Tingkat Lanjut tidak ikut di campuran.</p><h2>Alokasi Waktu</h2><p>Sekitar 5 menit di awal pelajaran.</p></div><div><h2>Cara Bermain</h2><ul><li>Murid membuka <b>rumatika.id/kelas</b>, lalu masuk dengan kode kelas.</li><li>Pilih jawaban, lalu nyatakan <b>Yakin</b> atau <b>Masih ragu</b>.</li><li>Pembalap maju begitu jawaban masuk. Cepat atau lambat menjawab tidak dinilai.</li><li>Soal terakhir berjarak dua kali.</li><li>Yang paling jauh menembus garis finis lebih dulu.</li></ul>' + tabelNilai + "</div></div>", "Panduan");
    }
    function tentang() {
      layar("tentang", '<div class="b-paper b-hal b-sempit"><h2>Pengembang</h2><p><b>Yunas Chandra Perdana, M.Pd.</b><br>Unit Kerja: SMPIT–SMAIT Nurul Ilmi<br>Surel: yunaschandra29@gmail.com</p><h2>Tentang Gim</h2><p><b>Balap Kelas</b> adalah gim pembuka pelajaran di Mode Kelas Rumatika untuk Matematika Fase D. Murid menjawab lima soal secara mandiri atau berkelompok, dan setiap jawaban menggerakkan pembalapnya di layar kelas. Setelah balapan, guru melihat kekeliruan yang perlu dibahas.</p><p>Musik latar: Fresh Start Bakery (nazmalvin) dan musik PORSENIKA. Huruf: Bricolage Grotesque dan Lexend (SIL Open Font License).</p></div>', "Tentang");
    }
    function halRekap() { layar("rekap", '<div class="b-paper b-hal"><h2>Balapan sebelumnya</h2>' + daftarRekap(tuntas(d)) + "</div>", "Rekap"); }

    /* ---------- balapan ---------- */
    /* sampai 12 peserta: semua tampil di lajur tetap. Lebih dari itu: 10 terdepan, saling menyalip. */
    function balapan() {
      var n = s.ikut.length, banyak = n > TAMPIL, L = s.ikut.slice();
      if (banyak && s.no) L.sort(function (a, b) { return s.tinggi[b.id] - s.tinggi[a.id] || a.nomor - b.nomor; });
      if (banyak) L = L.slice(0, TERDEPAN);
      var puncak = s.ikut.reduce(function (t, a) { return Math.max(t, s.tinggi[a.id]); }, 0), skala = s.tahap === "selesai" && puncak ? puncak : JAUH, ada = {}, majuAda = false;
      lintas.style.setProperty("--n", Math.max(L.length, 4));
      s.ikut.forEach(function (a) { if (lama[a.id] !== undefined && s.tinggi[a.id] > lama[a.id]) { majuAda = true; gas(a.id); } lama[a.id] = s.tinggi[a.id]; });
      L.forEach(function (a, i) {
        var b = P1[a.id]; ada[a.id] = 1;
        if (!b) {
          b = P1[a.id] = document.createElement("div"); b.className = "b-lajur";
          b.innerHTML = "<b>" + (kel ? "Kel. " : "No. ") + nomor(a) + '</b><div class="b-jalur"><div class="b-pembalap" style="--d:' + -(nomor(a) * .37 % 1).toFixed(2) + 's">' + rupa(s.arena, nomor(a)) + "</div></div><strong></strong>";
          lintas.appendChild(b);
        }
        b.style.setProperty("--i", i); b.style.setProperty("--x", Math.min(1, s.tinggi[a.id] / skala));
        b.classList.toggle("b-siap", s.tahap === "soal" && s.terjawab.indexOf(a.id) >= 0);
        b.classList.toggle("b-menang", s.tahap === "selesai" && puncak > 0 && s.tinggi[a.id] === puncak);
        $("strong", b).textContent = m(s.tinggi[a.id]);
      });
      Object.keys(P1).forEach(function (id) { if (!ada[id]) { P1[id].remove(); delete P1[id]; } });
      $(".b-sisa", pg).textContent = !n ? "Pembalap muncul di sini begitu gawai bergabung." : banyak ? TERDEPAN + (s.no ? " terdepan dari " : " dari ") + n + " " + unit(s) : "";
      if (majuAda && s.tahap === "soal") SUARA.maju();
    }
    function gas(id) { setTimeout(function () { var b = P1[id]; if (!b) return; b.classList.add("b-gas"); setTimeout(function () { b.classList.remove("b-gas"); }, 1700); }, 30); }
    function soalan(q) { return '<div class="b-isi' + (q.t.length > 85 || q.o.some(function (o) { return o.length > 24; }) ? " b-panjang" : "") + '"><h2 class="b-tanya">' + esc(q.t) + '</h2><ol class="b-pilihan">' + q.o.map(function (o, i) { return '<li class="' + (q.k === undefined ? "" : i === q.k ? "b-benar" : "b-pudar") + '"><b>' + HURUF[i] + "</b><span>" + esc(o) + "</span></li>"; }).join("") + "</ol></div>"; }
    var TAHAP = {
      lobi: function () {
        musik("menu");
        var q = qrcode(0, "M"); q.addData("https://rumatika.id/kelas/#" + x.kelas.kode); q.make();
        layar("lobi", '<div class="b-paper b-kartu b-lobi"><div class="b-qr" role="img" aria-label="Kode QR halaman masuk kelas">' + q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + '</div><div><p>Buka <b>rumatika.id/kelas</b>, lalu masuk ' + (kel ? "dengan kelompokmu" : "dengan nomor absenmu") + '</p><strong class="b-kode">' + esc(x.kelas.kode) + '</strong><p class="b-hitung" role="status"></p></div><div class="b-tumpuk">' + tombol("buka", "Mulai balapan") + tombol("tinjau", "Tinjau soal", "b-krem") + "</div></div>", ARENA[s.arena] + " · " + (kel ? "Kelompok" : "Mandiri") + " · " + s.judul);
      },
      soal: function () {
        musik("laju");
        layar("soal", '<div class="b-paper b-kartu"><div class="b-waktu"><i></i></div>' + soalan(s.soal) + '</div><strong class="b-detik" role="timer"></strong>', "Soal " + s.no + " dari " + s.n + (s.no === s.n ? " · Jarak dua kali!" : " · " + s.judul));
      },
      hasil: function () {
        layar("hasil", '<div class="b-paper b-kartu"><div class="b-bahas"><p><b>Jawaban ' + HURUF[s.soal.k] + ".</b> " + esc(s.soal.a) + "</p>" + tombol("tahan", "Tahan dulu", "b-krem") + tombol(s.no < s.n ? "buka" : "selesai", "") + "</div>" + soalan(s.soal) + "</div>", "Pembahasan soal " + s.no);
      },
      selesai: function () {
        layar("finis", '<div class="b-finis-teks"><span>Finis!</span></div>', "Balapan selesai");
        setTimeout(function () { if (!tutup && s && s.tahap === "selesai" && layarKini === "finis") podium(); }, tenang ? 600 : 3000);
      }
    };
    function podium() {
      musik("menu"); SUARA.juara(); kertas();
      var H = s.ikut.map(function (a) { return s.tinggi[a.id]; }).filter(function (h, i, a) { return h > 0 && a.indexOf(h) === i; }).sort(function (a, b) { return b - a; }).slice(0, 3);
      layar("podium", '<div class="b-podium">' + [1, 0, 2].map(function (i) {
        if (H[i] === undefined) return "<div></div>";
        var A = s.ikut.filter(function (a) { return s.tinggi[a.id] === H[i]; });
        return '<div class="b-juara b-j' + (i + 1) + '"><div class="b-naik">' + A.slice(0, 2).map(function (a) { return "<span>" + rupa(s.arena, nomor(a)) + "</span>"; }).join("") + "</div><p>" + (A.length > 3 ? A.length + " " + unit(s) : A.map(function (a) { return A.length > 1 ? (kel ? "Kel. " : "No. ") + nomor(a) : sebut(a); }).join(", ")) + '</p><div class="b-blok"><strong>' + (i + 1) + "</strong><span>" + m(H[i]) + "</span></div></div>";
      }).join("") + '</div><div class="b-paper b-hasil"><h2>' + (H.length ? "Selamat, para juara!" : "Belum ada yang maju") + "</h2><p>Rata-rata kelas <b>" + m(s.rata) + "</b></p>" + (s.rekor === null || !s.rata ? "" : s.rata > s.rekor ? '<p class="b-rekor">Rekor baru kelas ini!</p>' : "<p>Rekor kelas " + m(s.rekor) + "</p>") + '<div class="b-tumpuk">' + tombol("kekeliruan", "Lihat kekeliruan", "b-kuning") + tombol("lagi", "Main lagi", "b-biru") + tombol("jeda", "Selesai, letakkan gawai", "b-hijau") + "</div></div>", "Podium · " + s.judul);
    }
    function hitung() {
      var h = $(".b-hitung", isi), n = s.ikut.length;
      if (s.tahap === "lobi" && h) { h.innerHTML = "<b>" + n + (kel && x.kelompok() ? " dari " + x.kelompok() : "") + "</b> " + unit(s) + " siap"; $('[data-p="buka"]', isi).disabled = !n || mundur; }
      if (s.tahap === "soal") ket.textContent = "Soal " + s.no + " dari " + s.n + (s.no === s.n ? " · Jarak dua kali!" : "") + " · " + s.terjawab.length + "/" + n + " menjawab";
    }
    function labelLanjut() {
      var b = layarKini === "hasil" && $('[data-p="buka"], [data-p="selesai"]', isi); if (!b) return;
      var t = s.no < s.n ? (s.no + 1 === s.n ? "Soal terakhir" : "Lanjut") : "Garis finis", d2 = Math.max(0, Math.ceil((lanjut - performance.now()) / 1000));
      b.textContent = t + (tahan ? "" : " (" + d2 + ")");
    }
    function gambar(baru) {
      if (tutup) return;
      var pertama = !tanda; s = baru; if (s.tahap === "soal") J.pasang(s);
      var t = s.tahap + s.no;
      if (t !== tanda) {
        tanda = t; lengkap = 0; detikLalu = 0; tahan = false; mundur = false;
        if (s.tahap === "hasil") lanjut = performance.now() + JEDA_BAHAS;
        TAHAP[s.tahap](); labelLanjut();
        if (!pertama) { if (s.tahap === "soal") SUARA.buka(); else if (s.tahap === "hasil") SUARA.bahas(); else if (s.tahap === "selesai") Object.keys(P1).forEach(gas); }
      }
      if (s.tahap === "lobi" && banyakIkut >= 0 && s.ikut.length > banyakIkut) SUARA.gabung();
      banyakIkut = s.ikut.length;
      hitung(); balapan();
    }
    function hitungMundur() {
      if (mundur || !s || s.tahap !== "lobi") return; mundur = true; hitung();
      var o = document.createElement("div"); o.className = "b-mundur"; o.setAttribute("role", "status"); st.appendChild(o);
      ["3", "2", "1", "Mulai!"].forEach(function (t, i) { setTimeout(function () { if (tutup) return; o.innerHTML = "<span>" + t + "</span>"; if (i < 3) SUARA.detik(); }, i * 800); });
      setTimeout(function () { o.remove(); if (!tutup) { mundur = false; aksi("buka"); } }, 3100);
    }
    function kertas() {
      if (tenang) return;
      var k = document.createElement("div"); k.className = "b-kertas"; k.setAttribute("aria-hidden", "true");
      for (var i = 0, h = ""; i < 46; i++) h += '<i style="left:' + Math.random() * 100 + "%;background:" + WARNA[i % 8] + ";animation-delay:" + (Math.random() * 1.6).toFixed(2) + "s;animation-duration:" + (2.6 + Math.random() * 2).toFixed(2) + 's"></i>';
      k.innerHTML = h; st.appendChild(k); setTimeout(function () { k.remove(); }, 6500);
    }
    function alamat() { return dasar(x) + "/" + s.id; }
    function aksi(a) {
      if (sibuk || !s) return; sibuk = true; urut++;
      RK.api("POST", alamat(), { aksi: a, no: s.no }).then(gambar, function (e) { RK.kabar(e.message); if (s.tahap === "hasil") { tahan = true; labelLanjut(); } }).then(function () { sibuk = false; });
    }
    var tarik = setInterval(function () {
      if (!s || sibuk || narik || document.hidden || s.tahap === "selesai") return;
      narik = true; var u = urut, id = s.id;
      /* jawaban yang diminta sebelum guru menekan tombol sudah basi, jadi diabaikan */
      RK.api("GET", alamat()).then(function (b) { if (u === urut && s && s.id === id) gambar(b); }, function (e) { if (e.status === 404 || e.status === 401) { RK.kabar(e.message); selesai(); } }).then(function () { narik = false; });
    }, 1300);
    var detak = setInterval(function () {
      if (layarKini === "menu") cekMenu();
      if (!s) return;
      if (s.tahap === "hasil") { labelLanjut(); if (!tahan && !sibuk && !document.hidden && !$("dialog[open]") && performance.now() > lanjut) aksi(s.no < s.n ? "buka" : "selesai"); return; }
      if (s.tahap !== "soal") return;
      var d2 = Math.max(0, Math.ceil(J.sisa() / 1000)), el = $(".b-detik", isi);
      if (el) { el.textContent = d2; el.classList.toggle("b-genting", d2 <= 10); $(".b-waktu i", isi).style.width = J.bagian() * 100 + "%"; }
      if (d2 !== detikLalu) { detikLalu = d2; if (d2 <= 5 && d2 > 0) SUARA.detik(); }
      /* ditutup sendiri: semua sudah menjawab, atau waktunya habis (dengan jeda untuk jawaban yang masih di jalan) */
      if (s.ikut.length && s.terjawab.length >= s.ikut.length) { lengkap = lengkap || performance.now(); } else lengkap = 0;
      if (!sibuk && (J.sisa() < -1200 || (lengkap && performance.now() - lengkap > 1500))) aksi("bahas");
    }, 200);
    function selesai() {
      if (tutup) return; tutup = true; musik("");
      clearInterval(tarik); clearInterval(detak); pg.remove(); document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", kunci);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { /* abaikan */ });
      if (x.segar) x.segar(); if (tabEl && tabEl.isConnected) tab(tabEl, x);
    }
    var P = {
      mulai: muat, panduan: panduan, tentang: tentang, rekap: halRekap,
      lanjut: function () { var r = d.riwayat.find(function (y) { return y.tahap !== "selesai"; }); RK.api("GET", dasar(x) + "/" + r.id).then(pakai, function (e) { RK.kabar(e.message); }); },
      buka: function () { if (s.tahap === "lobi") hitungMundur(); else aksi("buka"); }, selesai: function () { aksi("selesai"); },
      tahan: function (b) { tahan = !tahan; if (!tahan) lanjut = performance.now() + JEDA_BAHAS; b.textContent = tahan ? "Jalan lagi" : "Tahan dulu"; labelLanjut(); },
      kekeliruan: function () { rekap(x, s); },
      lagi: function (b) { b.disabled = true; RK.api("GET", dasar(x)).then(function (r) { d = r; s = null; menu(); }, function (e) { b.disabled = false; RK.kabar(e.message); }); },
      musik: function (b) { MUSIK.nyala = !MUSIK.nyala; b.classList.toggle("b-mati", !MUSIK.nyala); musik(); },
      suara: function (b) { bisu = !bisu; b.classList.toggle("b-mati", bisu); }, penuh: layarPenuh,
      jeda: function () { RK.api("PATCH", "kelas/" + x.kelas.id, { jeda: true }).then(function () { selesai(); RK.kabar("Layar murid meminta gawai diletakkan."); }, function (e) { RK.kabar(e.message); }); },
      kembali: function () {
        if (["panduan", "tentang", "rekap"].indexOf(layarKini) >= 0) return menu();
        if (!s || s.tahap === "selesai") return selesai();
        RK.yakin("Hentikan balapan?", "Jawaban yang sudah masuk pada balapan ini akan dihapus.", "Ya, hentikan", function () { return RK.api("DELETE", alamat()).then(selesai); });
      },
      tinjau: function () {
        var d = RK.dialog('<h2>Tinjau soal</h2><p class="kecil">Kuncinya terlihat di sini. Matikan dulu tampilan proyektor bila murid sudah di kelas.</p><div id="b-tinjau" class="k-tumpuk"></div><div class="k-baris"><button type="button" class="tombol tombol-utama" data-tutup>Pakai soal ini</button><button type="button" class="tombol tombol-garis" id="b-acak">Ganti angkanya</button></div>', "b-dlg");
        function isi() { $("#b-tinjau", d).innerHTML = s.tinjau.map(function (q, i) { return '<div class="b-rekap"><p><b>' + (i + 1) + ". " + esc(q.t) + '</b></p><p class="kecil">' + q.o.map(function (o, j) { return (j === q.k ? "<b>" : "") + HURUF[j] + ". " + esc(o) + (j === q.k ? " (benar)</b>" : ""); }).join(" · ") + "</p></div>"; }).join(""); }
        isi();
        $("#b-acak", d).onclick = function () { var b = this; b.disabled = true; urut++; RK.api("POST", alamat(), { aksi: "acak" }).then(function (r) { gambar(r); isi(); }, function (e) { RK.kabar(e.message); }).then(function () { b.disabled = false; }); };
      }
    };
    pg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-p]"), r = e.target.closest("[data-b=rekap]");
      musik(); if (r) bukaRekap(x, r.dataset.id); else if (b && !b.disabled) P[b.dataset.p](b);
    });
    if (!MUSIK.nyala) $('[data-p="musik"]', pg).classList.add("b-mati"); if (bisu) $('[data-p="suara"]', pg).classList.add("b-mati");
    /* tombol spasi atau panah kanan dari remot presentasi */
    function kunci(e) {
      if ([" ", "ArrowRight", "PageDown"].indexOf(e.key) < 0 || $("dialog[open]") || /^(SELECT|INPUT)$/.test(e.target.tagName) || (e.key === " " && e.target.tagName === "BUTTON")) return;
      var b = $('[data-p="mulai"], [data-p="buka"], [data-p="selesai"]', isi);
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
    document.addEventListener("keydown", kunci);
    sampul();
    return { tutup: selesai };
  }

  /* ==================== murid ==================== */
  /* x: { id, token, nama: "Kelompok 3" / "Nomor 7", nomor, kelompok, peran(no), akar?, tutup() } */
  function murid(x) {
    var el = document.createElement("div"), s = null, J = jam(), tanda = "", pilih = -1, sibuk = false, urut = 0, mati = false, tunda;
    el.className = "b-hp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Balap Kelas");
    el.innerHTML = '<div class="b-hp-isi"></div>'; (x.akar || document.body).appendChild(el);
    var isi = $(".b-hp-isi", el);
    function balon() { return '<div class="b-hp-balon b-c-' + s.arena + '">' + rupa(s.arena, x.nomor) + "</div>"; }
    function tutup(p) { if (mati) return; mati = true; clearTimeout(tunda); clearInterval(detak); el.remove(); if (p) RK.kabar(p); if (x.tutup) x.tutup(); }

    function lobi() { isi.innerHTML = balon() + "<h1>" + esc(x.nama) + ' siap balapan</h1><p>Lihat layar kelas. Gim dimulai oleh gurumu.</p><div class="b-hp-kartu">' + tabelNilai + "<p>" + (x.kelompok ? "Diskusikan dulu, lalu jujur soal keyakinan kelompokmu." : "Jujur saja soal keyakinanmu.") + " Cepat atau lambat menjawab tidak memengaruhi nilai.</p></div>"; }
    function terkirim() { isi.innerHTML = kepala() + balon() + "<h1>" + (s.jawab ? "Jawaban " + HURUF[s.jawab.pilih] + " terkirim" : "Waktunya habis") + "</h1><p>" + (s.jawab ? (s.jawab.yakin ? "Kamu yakin." : "Kamu masih ragu.") + " Sambil menunggu, periksa lagi hitunganmu." : "Tidak apa-apa, ikuti pembahasannya di layar kelas.") + "</p>"; }
    function kepala() { return '<div class="b-kepala"><p class="b-alis">Soal ' + s.no + " dari " + s.n + (s.no === s.n ? " · jarak dua kali" : "") + '</p><strong class="b-detik" role="timer"></strong></div><div class="b-waktu"><i></i></div>'; }
    function soal() {
      var p = x.peran && x.peran(s.no); pilih = -1;
      isi.innerHTML = kepala() + (p ? '<p class="b-peran">' + esc(p) + "</p>" : "") + '<div class="b-hp-kartu"><h2 class="b-tanya">' + esc(s.soal.t) + '</h2><div class="b-tombol">' + s.soal.o.map(function (o, i) { return '<button type="button" data-o="' + i + '" aria-pressed="false"><b>' + HURUF[i] + "</b><span>" + esc(o) + "</span></button>"; }).join("") + '</div></div><div class="b-yakin" hidden><p><b>Seberapa yakin?</b></p><div><button type="button" data-y="1">Yakin<small>benar maju ' + 400 * kali() + " m<br>keliru diam</small></button><button type=\"button\" data-y=\"0\">Masih ragu<small>benar maju " + 300 * kali() + " m<br>keliru maju " + 100 * kali() + " m</small></button></div></div>";
    }
    function kali() { return s.no === s.n ? 2 : 1; }
    function hasil() {
      var q = s.soal, j = s.jawab, ok = j && j.pilih === q.k;
      isi.innerHTML = balon() + "<h1>" + (q.naik ? "Maju " + m(q.naik) : ok ? "Benar" : "Belum maju") + "</h1><p>" + (!j ? "Kamu belum sempat menjawab." : ok ? "Jawabanmu benar." : j.yakin ? "Tadi yakin, ternyata keliru. Cari tahu sebabnya, ya." : "Jawabannya keliru, tetapi kamu jujur masih ragu.") + '</p><div class="b-hp-kartu"><p>Jawaban yang benar: <b>' + HURUF[q.k] + ". " + esc(q.o[q.k]) + "</b></p><p>" + esc(q.a) + '</p></div><p>Jarakmu sekarang <b>' + m(s.tinggi) + "</b></p>";
      $(".b-hp-balon", isi).classList.toggle("b-melonjak", !!q.naik);
    }
    function akhir() {
      isi.innerHTML = balon() + "<h1>" + m(s.tinggi) + '</h1><p>Lihat juaranya di layar kelas.</p><button type="button" class="tombol k-kuning" data-y="tutup">Kembali ke kelas</button>';
    }
    function gambar(d) {
      if (mati) return; s = d;
      if (s.tahap === "soal") J.pasang(s);
      var t = s.tahap + s.no + (s.jawab ? "j" : ""); if (t === tanda) return; tanda = t; el.scrollTop = 0;
      if (s.tahap === "lobi") lobi(); else if (s.tahap === "soal") { if (s.jawab || s.sisa <= 0) terkirim(); else soal(); } else if (s.tahap === "hasil") hasil(); else akhir();
    }
    function kirim(yakin) {
      if (sibuk || pilih < 0) return; sibuk = true; urut++;
      Array.from(isi.querySelectorAll("button")).forEach(function (b) { b.disabled = true; });
      RK.api("POST", "m/balon/" + x.id, { no: s.no, pilih: pilih, yakin: yakin }, x.token).then(gambar, function (e) {
        RK.kabar(e.message); Array.from(isi.querySelectorAll("button")).forEach(function (b) { b.disabled = false; });
      }).then(function () { sibuk = false; });
    }
    function putar() {
      if (mati) return;
      if (document.hidden || sibuk) { tunda = setTimeout(putar, 1200); return; }
      var u = urut;
      RK.api("GET", "m/balon/" + x.id, undefined, x.token).then(function (d) { if (u === urut) gambar(d); }, function (e) { if (e.status === 404) tutup("Permainan sudah ditutup guru."); else if (e.status === 401) tutup(); })
        .then(function () { if (!mati && !(s && s.tahap === "selesai")) tunda = setTimeout(putar, 2000); });
    }
    var detak = setInterval(function () {
      if (!s || s.tahap !== "soal") return;
      var a = J.sisa(), t = $(".b-detik", isi);
      if (t) { t.textContent = Math.max(0, Math.ceil(a / 1000)); t.classList.toggle("b-genting", a <= 10000); $(".b-waktu i", isi).style.width = J.bagian() * 100 + "%"; }
      if (s.jawab || sibuk) return;
      /* sudah memilih tetapi belum menyatakan keyakinan: dikirim sebagai ragu */
      if (a < 500 && pilih >= 0 && a > -1200) kirim(false);
      else if (a <= 0 && $(".b-tombol", isi)) terkirim();
    }, 200);
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || b.disabled) return;
      if (b.dataset.o) {
        pilih = +b.dataset.o;
        Array.from(isi.querySelectorAll("[data-o]")).forEach(function (k) { k.setAttribute("aria-pressed", String(k === b)); });
        var y = $(".b-yakin", isi); if (y.hidden) { y.hidden = false; }
      } else if (b.dataset.y === "tutup") tutup(); else if (b.dataset.y) kirim(b.dataset.y === "1");
    });
    RK.api("POST", "m/balon/" + x.id, { no: 0 }, x.token).then(gambar, function (e) { if (e.status === 404) tutup(); }).then(function () { if (!mati) tunda = setTimeout(putar, 2000); });
    return { id: x.id, tutup: tutup };
  }

  return { audio: "/assets/audio/", tab: tab, panggung: panggung, murid: murid };
})();
