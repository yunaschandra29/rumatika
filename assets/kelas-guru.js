/* RUMATIKA — halaman guru Mode Kelas (/kelas/guru/) */
(function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, akar = $("#k-akar");
  var K = {}, G = null, calon = null, clientId = "", daftar = [], aktif = "", C = null, tab = "pantau", lihat = "", sidik = "";
  var USIA = ["Di bawah 25", "25–34", "35–44", "45–54", "55 ke atas"], JENJANG = ["SD", "SMP", "SMA/SMK"];

  function galat(e) { RK.kabar(e.message); if (e.status === 401) mulai(); }
  function opsi(a, v, kosong) { return '<option value="">' + kosong + "</option>" + a.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + esc(x) + "</option>"; }).join(""); }

  /* ---------- masuk ---------- */
  function layarMasuk() {
    akar.innerHTML = RK.ruang("guru", "Selamat datang, Bapak/Ibu guru", "Lihat di mana murid Anda salah paham, langsung dari hasil mereka bermain.",
      '<div class="k-tumpuk"><h2>Masuk dengan Google</h2><div id="tombol-google" style="min-height:44px"></div><p class="k-info kecil">Bisa memakai akun belajar.id atau Gmail. Rumatika tidak pernah menerima kata sandi Anda.</p>' +
      '<ul class="k-dapat"><li>Buat kelas dan bagikan kodenya</li><li>Tugaskan gim, MPI, atau lab maya</li><li>Pantau hasilnya per bagian</li></ul></div>' +
      '<p class="kecil">Gratis untuk semua guru. <a href="/privasi/">Kebijakan Privasi</a> · <a href="/kelas/">Bukan guru?</a></p>');
    var info = $(".k-info");
    if (/FBAN|FBAV|Instagram|; wv\)/.test(navigator.userAgent)) info.textContent = "Halaman ini terbuka di dalam aplikasi lain, dan Google tidak mengizinkan login dari sana. Buka rumatika.id/kelas/guru di Chrome atau Safari.";
    function pasang() {
      google.accounts.id.initialize({ client_id: clientId, ux_mode: "popup", callback: function (r) {
        info.textContent = "Sedang masuk…";
        RK.api("POST", "masuk", { credential: r.credential }).then(terima).catch(function (e) { info.textContent = e.message; });
      } });
      google.accounts.id.renderButton($("#tombol-google"), { theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "id" });
    }
    if (window.google && google.accounts) return pasang();
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onerror = function () { info.textContent = "Tombol Google belum termuat. Periksa sambungan internet atau matikan pemblokir iklan, lalu muat ulang halaman ini."; };
    s.onload = pasang;
    document.head.appendChild(s);
  }
  function terima(d) { G = d.guru || null; calon = d.calon || null; if (G) return muatDaftar(); layarBio(); }

  /* ---------- biodata ---------- */
  function layarBio(ubah) {
    var b = ubah ? G : calon, prov = [], wil = {};
    akar.innerHTML = '<form class="k-kotak k-tumpuk k-isian"><div><h2>' + (ubah ? "Ubah biodata" : "Lengkapi biodata") + '</h2><p class="kecil">' + (ubah ? "" : "Cukup sekali. ") + "Masuk sebagai " + esc(b.email) + "</p></div>" +
      '<div class="k-kisi"><div><label for="b-nama">Nama lengkap</label><input id="b-nama" maxlength="60" autocomplete="name" required value="' + esc(b.nama) + '"></div><div><label for="b-usia">Rentang usia</label><select id="b-usia" required>' + opsi(USIA, b.usia, "Pilih usia") + "</select></div></div>" +
      '<div class="k-kisi"><div><label for="b-unit">Unit kerja</label><input id="b-unit" maxlength="80" autocomplete="organization" required placeholder="Nama sekolah" value="' + esc(b.unit) + '"></div><div><label for="b-jenjang">Jenjang yang diajar</label><select id="b-jenjang" required>' + opsi(JENJANG, b.jenjang, "Pilih jenjang") + "</select></div></div>" +
      '<div class="k-kisi"><div><label for="b-prov">Provinsi</label><select id="b-prov" required></select></div><div><label for="b-kab">Kabupaten/kota</label><select id="b-kab" required></select></div><div><label for="b-kec">Kecamatan</label><select id="b-kec" required></select></div></div>' +
      (ubah ? "" : '<label class="k-cek"><input type="checkbox" id="b-setuju" required><span>Saya menyetujui <a href="/privasi/" target="_blank" rel="noopener">Kebijakan Privasi Rumatika</a>.</span></label>') +
      '<p class="k-galat" role="alert" hidden></p><div class="k-baris"><button type="submit" class="tombol tombol-utama">' + (ubah ? "Simpan" : "Simpan dan mulai") + '</button><button type="button" class="tombol tombol-garis" id="b-batal">Batal</button></div></form>';
    var sp = $("#b-prov"), sk = $("#b-kab"), sc = $("#b-kec");
    function isiKab(v) { sk.innerHTML = opsi(Object.keys(wil), v, "Pilih kabupaten/kota"); }
    function isiKec(v) { sc.innerHTML = opsi(wil[sk.value] || [], v, "Pilih kecamatan"); }
    function ambilWil() {
      var p = prov.find(function (x) { return x[1] === sp.value; });
      wil = {}; isiKab(); isiKec();
      return p ? fetch("/data/wilayah/" + p[0] + ".json").then(function (r) { return r.json(); }).then(function (d) { if (sp.value === p[1]) { wil = d; isiKab(); isiKec(); } }) : Promise.resolve();
    }
    isiKab(); isiKec();
    fetch("/data/wilayah/provinsi.json").then(function (r) { return r.json(); }).then(function (d) {
      prov = d.provinsi;
      sp.innerHTML = opsi(prov.map(function (x) { return x[1]; }), b.prov, "Pilih provinsi");
      if (b.prov) return ambilWil().then(function () { isiKab(b.kab); isiKec(b.kec); });
    }).catch(function () { RK.kabar("Daftar wilayah belum termuat. Muat ulang halaman."); });
    sp.onchange = function () { ambilWil().catch(function () { RK.kabar("Daftar wilayah belum termuat. Coba pilih lagi."); }); };
    sk.onchange = function () { isiKec(); };
    $("#b-batal").onclick = function () { if (ubah) gambar(); else keluar(); };
    $("form", akar).onsubmit = function (e) {
      e.preventDefault();
      var g = $(".k-galat", akar), t = $("button[type=submit]", akar), v = function (i) { return $("#b-" + i).value; };
      g.hidden = true; t.disabled = true;
      RK.api("PUT", "biodata", { nama: v("nama"), usia: v("usia"), unit: v("unit"), jenjang: v("jenjang"), prov: v("prov"), kab: v("kab"), kec: v("kec"), setuju: ubah ? undefined : $("#b-setuju").checked })
        .then(function (d) { if (ubah) { G = d.guru; gambar(); RK.kabar("Biodata tersimpan."); } else return terima(d); })
        .catch(function (x) { g.textContent = x.message; g.hidden = false; t.disabled = false; });
    };
    scrollTo(0, 0);
  }
  function kosongkan() { G = null; C = null; aktif = ""; lihat = ""; tab = "pantau"; }
  function keluar() { RK.api("POST", "keluar", {}).then(function () { kosongkan(); mulai(); }, galat); }

  /* ---------- kelas ---------- */
  function muatDaftar(pilih) {
    return RK.api("GET", "kelas").then(function (d) {
      daftar = d.kelas;
      if (pilih) aktif = pilih;
      if (!daftar.some(function (k) { return k.id === aktif; })) aktif = daftar.length ? daftar[0].id : "";
      if (!aktif) { C = null; return gambar(); }
      return muatKelas();
    });
  }
  function muatKelas() {
    var id = aktif;
    return RK.api("GET", "kelas/" + id).then(function (d) {
      if (id !== aktif) return;
      sidik = JSON.stringify(d); C = d;
      if (!d.tugas.some(function (t) { return t.karya === lihat; })) lihat = d.tugas.length ? d.tugas[0].karya : "";
      gambar();
    });
  }
  /* pembaruan berkala saat guru memantau */
  function sedangMemantau() { return C && G && tab === "pantau" && !document.hidden && !$("dialog[open]") && $(".k-tab") && !(document.activeElement && document.activeElement.tagName === "SELECT"); }
  setInterval(function () {
    if (!sedangMemantau()) return;
    var id = aktif;
    RK.api("GET", "kelas/" + id).then(function (d) {
      if (id !== aktif || !sedangMemantau() || JSON.stringify(d) === sidik) return;
      sidik = JSON.stringify(d); C = d; gambar();
    }, function (e) { if (e.status === 401) mulai(); });
  }, 15000);

  function hasil(m, id) { var o = {}; C.hasil.forEach(function (h) { if (h.murid === m.id && h.karya === id) o[h.misi] = h; }); return o; }
  function sulit(h) { return !!(h && h.selesai && (h.bintang === 1 || h.dibantu)); }
  function sel(h) {
    if (!h) return '<i aria-label="belum">–</i>';
    if (!h.selesai) return '<i class="k-sedang" aria-label="sedang dikerjakan">…</i>';
    return '<i class="' + (sulit(h) ? "k-sulit" : "k-ok") + '" aria-label="tuntas' + (h.keliru === null ? "" : ", " + h.keliru + " jawaban keliru") + '">' + (h.keliru === null ? "✓" : h.keliru) + "</i>";
  }
  /* mode kelompok: satu baris = satu kelompok (nomor 101 = kelompok 1) */
  function kel() { return C.kelas.mode === "kelompok"; }
  function baris() { return C.murid.filter(function (m) { return !!m.anggota === kel(); }); }
  function sebut(m) { return m.anggota ? "Kelompok " + (m.nomor - 100) : "Nomor absen " + m.nomor; }
  function unit() { return kel() ? "kelompok" : "murid"; }
  function kecil1(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  var kosongKelompok = '<div class="k-kosong"><h3>Kelompok belum dibagi</h3><p>Satu gawai dipakai satu kelompok. Tentukan anggotanya dengan nomor absen, lalu tampilkan di layar kelas.</p><button type="button" class="tombol tombol-utama" data-a="atur">Bagi kelompok</button></div>';
  var kosongTugas = '<div class="k-kosong"><h3>Belum ada tugas</h3><p>Pilih gim atau MPI yang akan dimainkan kelas ini.</p><button type="button" class="tombol tombol-utama" data-a="tambah">Pilih tugas pertama</button></div>';

  function pantau() {
    if (!C.tugas.length) return kosongTugas;
    if (!baris().length && kel()) return kosongKelompok;
    if (!baris().length) return '<div class="k-kosong"><h3>Belum ada murid yang masuk</h3><p>Bagikan kode ' + esc(C.kelas.kode) + '. Nomor absen murid muncul di sini begitu mereka masuk.</p><button type="button" class="tombol tombol-utama" data-a="layar">Tampilkan kode di layar kelas</button></div>';
    var k = K[lihat], n = k.misi.length, V = baris().map(function (m) { return hasil(m, lihat); });
    var tuntas = V.filter(function (v) { return Object.keys(v).filter(function (i) { return v[i].selesai; }).length === n; }).length;
    var mulaiN = V.filter(function (v) { return Object.keys(v).length; }).length;
    var bantu = V.filter(function (v) { return Object.keys(v).some(function (i) { return sulit(v[i]); }); }).length;
    var H = k.misi.map(function (nama, i) {
      var d = V.filter(function (v) { return v[i + 1] && v[i + 1].selesai; }), s = d.filter(function (v) { return sulit(v[i + 1]); }).length;
      return { nama: nama, i: i, d: d.length, s: s, p: d.length ? s / d.length : 0 };
    }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.p - a.p || b.s - a.s; }).slice(0, 3);
    return '<label class="k-label" for="pl">Tugas yang dipantau</label><select class="k-pilih" id="pl">' + C.tugas.map(function (t) { return '<option value="' + t.karya + '"' + (t.karya === lihat ? " selected" : "") + ">" + esc(K[t.karya].judul) + "</option>"; }).join("") + "</select>" +
      '<div class="k-angka"><div><b>' + tuntas + "/" + V.length + "</b><span>" + unit() + " tuntas semua bagian</span></div><div><b>" + (mulaiN - tuntas) + "</b><span>masih mengerjakan</span></div><div><b>" + bantu + "</b><span>perlu dibantu di satu bagian atau lebih</span></div></div>" +
      '<div class="k-peta" style="--n:' + n + '"><div class="k-r k-kepala"><b class="kecil">' + (kel() ? "Kel." : "Absen") + "</b>" + k.misi.map(function (x, i) { return '<i title="' + esc(x) + '">' + (i + 1) + "</i>"; }).join("") + "</div>" +
      baris().map(function (m, j) { return '<button type="button" class="k-r" data-a="murid:' + m.id + '"><b>' + (kel() ? "Kel. " + (m.nomor - 100) : "No. " + m.nomor) + "</b>" + k.misi.map(function (_, i) { return sel(V[j][i + 1]); }).join("") + "</button>"; }).join("") +
      '<div class="k-ket"><span style="--w:#A9C1F8">tuntas dengan lancar</span><span style="--w:#FFD240">tuntas, tetapi banyak keliru atau dibantu kunci</span><span style="--w:var(--garis)">… sedang, – belum</span></div></div>' +
      '<p class="kecil" style="margin-top:8px">Kolom adalah nomor bagian. Angka di kotak adalah banyak jawaban keliru; tanda ✓ berarti tuntas dan karya ini tidak menghitung kekeliruan. Ketuk satu baris untuk rinciannya.</p>' +
      (H.length ? '<section class="k-seksi"><h2>Bagian tersulit: ' + esc(H[0].nama) + '</h2><div class="k-batang" style="--w:#FFD240">' + H.map(function (x) { return '<div><div class="k-jd"><span>' + (x.i + 1) + ". " + esc(x.nama) + "</span><b>" + x.s + " dari " + x.d + " " + unit() + '</b></div><div class="k-g"><u style="width:' + x.p * 100 + '%"></u></div></div>'; }).join("") + "</div>" +
        (k.saran ? '<div class="k-saran"><h3>Bahas di awal pertemuan berikutnya</h3><p><b>Kekeliruan yang umum di bagian ini:</b> ' + esc(kecil1(k.keliru[H[0].i])) + ".</p><p>" + esc(k.saran[H[0].i]) + "</p></div>" : '<p class="kecil">Tanyakan pada murid langkah mana yang membuat mereka ragu di bagian ini.</p>') + "</section>" : "") + tesKelas() +
      '<section class="k-seksi"><h2>Pindahkan ke daftar nilai</h2><p class="kecil">Berkas Excel berisi hasil semua tugas di kelas ini. Karena memuat hasil belajar murid, simpan dan bagikan seperlunya.</p><div><button type="button" class="tombol tombol-garis" data-a="excel">Unduh Excel</button></div></section>';
  }
  /* ---------- TKA Bisa!: nilai simulasi dan topik yang masih keliru, selalu per murid ---------- */
  var TOPIK_TKA = {"b1": "Bilangan Real dan Estimasi", "b2": "Faktorisasi Prima, FPB, dan KPK", "b3": "Rasio, Skala, dan Laju", "b4": "Perbandingan Senilai dan Berbalik Nilai", "a1": "Bentuk Aljabar", "a2": "Persamaan dan Pertidaksamaan Linear", "a3": "Sistem Persamaan Linear Dua Variabel", "a4": "Relasi dan Fungsi", "a5": "Barisan dan Deret", "g1": "Hubungan Antarsudut", "g2": "Teorema Pythagoras", "g3": "Kekongruenan dan Kesebangunan", "g4": "Jaring-jaring Bangun Ruang", "g5": "Transformasi Geometri", "g6": "Keliling, Luas, dan Volume", "d1": "Penyajian Data", "d2": "Pemusatan dan Penyebaran Data", "d3": "Peluang"};
  function angkaTka(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }
  function topikTka(x) { var o = {}; Object.keys(x.p).forEach(function (i) { x.p[i].e.forEach(function (t) { o[t] = 1; }); }); return Object.keys(TOPIK_TKA).filter(function (t) { return o[t]; }); }
  function barisTka() { return C.murid.filter(function (m) { return !m.anggota; }).map(function (m) { var x = C.tka.find(function (y) { return y.murid === m.id; }); return x && { m: m, m_: x.m, p: x.p, ulang: topikTka(x), latih: Object.keys(x.m).filter(function (t) { return x.m[t].l !== undefined; }) }; }).filter(Boolean); }
  function tka() {
    var B = barisTka();
    if (!B.length) return '<div class="k-kosong"><h3>Belum ada murid di TKA Bisa!</h3><p>Minta murid membuka rumatika.id/tka/smp, menekan <b>Masuk</b>, lalu mengisi kode ' + esc(C.kelas.kode) + ', nomor absen, dan PIN. Nilainya muncul di sini.</p><a class="tombol tombol-utama" href="/tka/smp/" target="_blank" rel="noopener">Lihat TKA Bisa!</a></div>';
    var N = [], hit = {}, uji = B.filter(function (b) { return Object.keys(b.p).length; });
    uji.forEach(function (b) { Object.keys(b.p).forEach(function (i) { N.push(b.p[i].n); }); b.ulang.forEach(function (t) { hit[t] = (hit[t] || 0) + 1; }); });
    var H = Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; }).slice(0, 5);
    return '<div class="k-angka"><div><b>' + B.length + "</b><span>murid memakai TKA Bisa!</span></div><div><b>" + uji.length + "</b><span>murid sudah menyelesaikan simulasi</span></div><div><b>" + (N.length ? angkaTka(N.reduce(function (a, b) { return a + b; }, 0) / N.length) : "–") + "</b><span>rata-rata nilai simulasi</span></div></div>" +
      '<div class="k-peta k-peta-tka" style="--n:5"><div class="k-r k-kepala"><b class="kecil">Absen</b>' + [1, 2, 3, 4, 5].map(function (i) { return "<i>Paket " + i + "</i>"; }).join("") + "</div>" +
      B.map(function (b) { return '<button type="button" class="k-r" data-a="tka:' + b.m.id + '"><b>No. ' + b.m.nomor + "</b>" + [0, 1, 2, 3, 4].map(function (i) { var x = b.p[i]; return x ? '<i class="' + (x.n < 50 ? "k-sulit" : "k-ok") + '">' + Math.round(x.n) + "</i>" : '<i aria-label="belum">–</i>'; }).join("") + "</button>"; }).join("") +
      '<div class="k-ket"><span style="--w:#A9C1F8">50 ke atas</span><span style="--w:#FFD240">di bawah 50</span><span style="--w:var(--garis)">– belum</span></div></div>' +
      '<p class="kecil" style="margin-top:8px">Angka adalah nilai terakhir tiap paket, dibulatkan. Ketuk satu baris untuk melihat topik yang perlu diulang murid itu.</p>' +
      (H.length ? '<section class="k-seksi"><h2>Topik yang paling banyak keliru</h2><div class="k-batang" style="--w:#FFD240">' + H.map(function (t) { return '<div><div class="k-jd"><span>' + TOPIK_TKA[t] + "</span><b>" + hit[t] + " dari " + uji.length + ' murid</b></div><div class="k-g"><u style="width:' + hit[t] / uji.length * 100 + '%"></u></div></div>'; }).join("") + "</div></section>" : "");
  }
  function rinciTka(id) {
    var b = barisTka().find(function (x) { return x.m.id === id; });
    if (!b) return;
    var P = Object.keys(b.p);
    RK.dialog("<h2>Nomor absen " + b.m.nomor + "</h2>" + (P.length ? "<p>" + P.map(function (i) { return "Paket " + (+i + 1) + ": <b>" + angkaTka(b.p[i].n) + "</b>" + (b.p[i].b > b.p[i].n ? " (terbaik " + angkaTka(b.p[i].b) + ")" : ""); }).join("<br>") + "</p>" : "<p>Belum menyelesaikan simulasi.</p>") +
      (b.ulang.length ? "<h3>Topik yang masih keliru</h3><p>" + b.ulang.map(function (t) { return TOPIK_TKA[t]; }).join("<br>") + "</p>" : "") +
      "<h3>Latihan topik</h3><p>" + (b.latih.length ? b.latih.map(function (t) { return TOPIK_TKA[t] + ": " + b.m_[t].l + "/5"; }).join("<br>") : "Belum ada latihan yang diselesaikan.") + '</p><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>');
  }
  function tesKelas() {
    var t = C.tugas.find(function (x) { return x.karya === lihat; });
    if (!t || !t.tes) return "";
    var P = baris().map(function (m) { var o = {}; C.tes.forEach(function (x) { if (x.murid === m.id && x.karya === lihat) o[x.jenis] = x.skor; }); return o; });
    var D = P.filter(function (o) { return o.awal !== undefined && o.akhir !== undefined; });
    var nA = P.filter(function (o) { return o.awal !== undefined; }).length;
    if (!D.length) return '<section class="k-seksi"><h2>Tes awal dan tes akhir</h2><p class="kecil">' + nA + " dari " + P.length + " " + unit() + " sudah mengerjakan tes awal. Perbandingannya muncul setelah ada yang menyelesaikan tes akhir.</p></section>";
    var r = function (j) { return D.reduce(function (n, o) { return n + o[j]; }, 0) / D.length; }, a = r("awal"), b = r("akhir"), g = a < 100 ? (b - a) / (100 - a) : null;
    return '<section class="k-seksi"><h2>Tes awal dan tes akhir</h2><div class="k-batang">' + [["Rata-rata tes awal", a], ["Rata-rata tes akhir", b]].map(function (x) { return '<div><div class="k-jd"><span>' + x[0] + "</span><b>" + Math.round(x[1]) + '</b></div><div class="k-g"><u style="width:' + x[1] + '%"></u></div></div>'; }).join("") + "</div>" +
      '<p class="kecil">Dari ' + D.length + " " + unit() + " yang mengerjakan keduanya." + (g === null ? "" : " N-gain kelas " + g.toFixed(2).replace(".", ",").replace("-", "−") + " (" + (g >= 0.7 ? "tinggi" : g >= 0.3 ? "sedang" : "rendah") + ").") + "</p></section>";
  }
  /* ---------- ekspor Excel: berkas dibuat di perangkat guru ---------- */
  function lembarExcel(klp, akhiran) {
    var M = C.murid.filter(function (m) { return !!m.anggota === klp; }), T = C.tugas.filter(function (t) { return K[t.karya]; });
    var kpl = function (a) { return a.map(function (v) { return { v: v, g: "kepala" }; }); };
    var no = function (m) { return klp ? m.nomor - 100 : m.nomor; }, sebutan = klp ? "Kelompok" : "No. absen";
    var tgl = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    var atas = function (j) { return [[{ v: j + " " + C.kelas.nama, g: "judul" }], [{ v: G.unit + " · diunduh " + tgl + (klp ? " · hasil milik kelompok, bukan perorangan" : ""), g: "redup" }], []]; };
    var L = [{ nama: "Rekap" + akhiran, beku: 4, lebar: [klp ? 11 : 10, klp ? 24 : 30].concat(T.reduce(function (a) { return a.concat(17, 13); }, [])),
      baris: atas("Rekap").concat([kpl([sebutan, klp ? "Anggota (no. absen)" : "Nama (isi sendiri)"].concat(T.reduce(function (a, t) { var k = K[t.karya]; return a.concat(k.judul + ": bagian tuntas (dari " + k.misi.length + ")", k.judul + ": ketuntasan"); }, [])))],
        M.map(function (m) { return [no(m), klp ? m.anggota.join(", ") : null].concat(T.reduce(function (a, t) { var h = hasil(m, t.karya), n = K[t.karya].misi.length, d = K[t.karya].misi.filter(function (_, i) { return h[i + 1] && h[i + 1].selesai; }).length; return a.concat(d, { v: d / n, g: "persen" }); }, [])); })) },
    { nama: "Rincian" + akhiran, beku: 4, lebar: [10, 34, 9, 34, 18, 14, 14, 14].concat(klp ? [22] : []),
      baris: atas("Rincian per bagian").concat([kpl([sebutan, "Karya", "Bagian", "Nama bagian", "Status", "Keliru pertama kali", "Keliru terakhir", "Dibantu kunci"].concat(klp ? ["Yang ikut (no. absen)"] : []))],
        M.reduce(function (a, m) { T.forEach(function (t) { var k = K[t.karya], h = hasil(m, t.karya); k.misi.forEach(function (n, i) { var x = h[i + 1], s = x && x.selesai; a.push([no(m), k.judul, i + 1, n, !x ? "Belum" : s ? "Tuntas" : "Sedang dikerjakan", s ? x.awal : null, s ? x.keliru : null, s ? (x.dibantu ? "Ya" : "Tidak") : null].concat(klp ? [x && x.oleh ? x.oleh.join(", ") : null] : [])); }); }); return a; }, [])) }];
    var S = [];
    M.forEach(function (m) { T.forEach(function (t) {
      var o = {}; C.tes.forEach(function (x) { if (x.murid === m.id && x.karya === t.karya) o[x.jenis] = x.skor; });
      if (!t.tes && o.awal === undefined && o.akhir === undefined) return;
      var dua = o.awal !== undefined && o.akhir !== undefined && o.awal < 100;
      S.push([no(m), K[t.karya].judul, o.awal, o.akhir, dua ? { v: Math.round((o.akhir - o.awal) / (100 - o.awal) * 100) / 100, g: "desimal" } : null]);
    }); });
    if (S.length) L.push({ nama: "Tes" + akhiran, beku: 4, lebar: [10, 34, 12, 12, 12], baris: atas("Tes awal dan tes akhir").concat([kpl([sebutan, "Karya", "Tes awal", "Tes akhir", "N-gain"])], S) });
    return L;
  }
  function unduhExcel() {
    var utama = kel(), lain = C.murid.filter(function (m) { return !!m.anggota !== utama && C.hasil.some(function (h) { return h.murid === m.id; }); }).length;
    var L = lembarExcel(utama, "").concat(lain ? lembarExcel(!utama, utama ? " (sendiri)" : " (kelompok)") : []);
    L.push({ nama: "Keterangan", lebar: [100], baris: [[{ v: "Cara membaca", g: "judul" }],
      ["Rumatika tidak menyimpan nama murid. Isi kolom Nama sendiri sesuai nomor absen."],
      ["Ketuntasan adalah banyak bagian yang selesai dibagi banyak bagian di karya itu. Ini bukan nilai penguasaan materi."],
      ["Kolom keliru yang kosong berarti belum tuntas, atau karya itu tidak mencatat banyak jawaban keliru."],
      ["Tes awal dan tes akhir terdiri atas 5 soal dengan skor 0 sampai 100, dan hanya ada di karya yang mendukungnya."],
      ["N-gain = (tes akhir - tes awal) : (100 - tes awal). Rendah di bawah 0,3; sedang 0,3 sampai kurang dari 0,7; tinggi mulai 0,7. Kosong jika salah satu tes belum dikerjakan atau tes awal sudah 100."],
      ["Di mode kelompok, hasil dan skor tes adalah milik kelompok, bukan nilai tiap murid."],
      ["Berkas ini memuat hasil belajar murid. Simpan dan bagikan seperlunya."]] });
    var d = new Date(), dua = function (n) { return (n < 10 ? "0" : "") + n; };
    REXCEL.unduh("Hasil " + C.kelas.nama.replace(/[^\p{L}\p{N} ._-]+/gu, " ").replace(/\s+/g, " ").trim() + " " + d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate()) + ".xlsx", L);
    RK.kabar("Berkas Excel sedang diunduh.");
  }
  function tugas() {
    if (!C.tugas.length) return kosongTugas;
    return '<div class="k-baris" style="justify-content:space-between"><h2>Tugas kelas</h2><button type="button" class="tombol tombol-utama" data-a="tambah">Tambah tugas</button></div>' + C.tugas.map(function (t) {
      var k = K[t.karya], d = baris().filter(function (m) { var h = hasil(m, t.karya); return k.misi.every(function (_, i) { return h[i + 1] && h[i + 1].selesai; }); }).length;
      return '<div class="k-tugas"><img src="/' + esc(k.sampul) + '" alt=""><div><h3>' + esc(k.judul) + '</h3><p class="kecil">' + esc(k.topik) + " · " + k.misi.length + " bagian · " + d + " dari " + baris().length + " " + unit() + ' tuntas</p>' + (k.saran ? '<label class="k-cek"><input type="checkbox" data-tes="' + k.id + '"' + (t.tes ? " checked" : "") + "><span>Tes awal dan tes akhir</span></label>" : "") +
        '<div class="k-baris"><button type="button" class="tombol tombol-garis" data-a="pantaukan:' + k.id + '">Pantau</button><button type="button" class="tombol tombol-garis k-bahaya" data-a="hapustugas:' + k.id + '">Hapus</button></div></div></div>';
    }).join("");
  }
  function caraMain() {
    return '<div class="k-isian" style="margin-bottom:20px"><label for="mode">Cara bermain</label><select id="mode"><option value="kelompok"' + (kel() ? " selected" : "") + '>Berkelompok, satu gawai per kelompok</option><option value="sendiri"' + (kel() ? "" : " selected") + ">Sendiri, satu gawai per murid</option></select></div>";
  }
  function kelola() {
    return '<section class="k-seksi"><h3>Kelola kelas</h3><div class="k-baris"><button type="button" class="tombol tombol-garis" data-a="nama">Ganti nama kelas</button><button type="button" class="tombol tombol-garis k-bahaya" data-a="hapuskelas">Hapus kelas</button></div><p class="kecil">Hapus kelas di akhir tahun ajaran. Kelas yang tidak dipakai selama 12 bulan terhapus otomatis.</p></section>';
  }
  function kelompok() {
    var B = baris();
    return caraMain() + (!B.length ? kosongKelompok : '<div class="k-baris" style="justify-content:space-between"><h2>' + B.length + ' kelompok</h2><div class="k-baris"><button type="button" class="tombol k-kuning" data-a="layarkelompok">Tampilkan di layar</button><button type="button" class="tombol tombol-garis" data-a="atur">Ubah kelompok</button></div></div>' +
      B.map(function (m) { return '<div class="k-baris-data"><span><b>' + sebut(m) + '</b><br><span class="kecil">Absen ' + m.anggota.join(", ") + (m.hadir ? "<br>Terakhir ikut (" + m.hadirTanggal.split("-").reverse().slice(0, 2).join("/") + "): " + m.hadir.join(", ") : "") + "</span></span>" + (m.pinKosong ? '<span class="kecil">Belum masuk</span>' : '<button type="button" class="tombol tombol-garis" data-a="pin:' + m.id + '">Atur ulang PIN</button>') + "</div>"; }).join("")) + kelola();
  }
  function murid() {
    if (kel()) return kelompok();
    return caraMain() + "<h2>" + baris().length + ' murid sudah masuk</h2><p class="kecil" style="margin:6px 0 14px">Rumatika hanya menyimpan nomor absen, PIN teracak, dan hasil belajar. Cocokkan nomornya dengan daftar hadir Anda.</p>' +
      '<label class="k-cek"><input type="checkbox" id="buka"' + (C.kelas.terbuka ? " checked" : "") + "><span>Murid baru boleh masuk. Matikan setelah semua murid masuk, supaya nomor absen tidak dipakai orang lain.</span></label>" +
      baris().map(function (m) { return '<div class="k-baris-data"><b>Nomor ' + m.nomor + "</b>" + (m.pinKosong ? '<span class="kecil">Menunggu PIN baru</span>' : '<button type="button" class="tombol tombol-garis" data-a="pin:' + m.id + '">Atur ulang PIN</button>') + "</div>"; }).join("") + kelola();
  }
  function akun() {
    return "<h2>" + esc(G.nama) + '</h2><p class="kecil" style="margin-bottom:10px">' + esc(G.email) + "</p>" +
      [["Unit kerja", G.unit], ["Jenjang", G.jenjang], ["Rentang usia", G.usia], ["Kecamatan", G.kec], ["Kabupaten/kota", G.kab], ["Provinsi", G.prov]].map(function (x) { return '<div class="k-baris-data"><span class="kecil">' + x[0] + "</span><b>" + esc(x[1]) + "</b></div>"; }).join("") +
      '<div class="k-baris" style="margin-top:20px">' + (G.founder ? '<a class="tombol tombol-utama" href="/kelas/founder/">Dasbor Founder</a>' : "") + '<button type="button" class="tombol tombol-garis" data-a="biodata">Ubah biodata</button><a class="tombol tombol-garis" href="/privasi/">Kebijakan Privasi</a><button type="button" class="tombol tombol-garis" data-a="keluar">Keluar</button><button type="button" class="tombol tombol-garis k-bahaya" data-a="hapusakun">Hapus akun</button></div>';
  }
  function gambar() {
    if (!C && tab !== "akun") tab = "pantau";
    akar.innerHTML = (C ? '<div class="k-papan"><div class="k-atas"><select class="k-pilih" id="pk" aria-label="Pilih kelas">' + daftar.map(function (k) { return '<option value="' + k.id + '"' + (k.id === aktif ? " selected" : "") + ">" + esc(k.nama) + "</option>"; }).join("") + '</select><button type="button" class="tombol tombol-garis" data-a="baru">Buat kelas</button></div>' +
      '<div><p>Kode masuk murid di rumatika.id/kelas</p><p class="k-kode">' + esc(C.kelas.kode) + '</p></div><div class="k-baris"><button type="button" class="tombol k-kuning" data-a="layar">Tampilkan di layar kelas</button><button type="button" class="tombol tombol-garis" data-a="salin">Salin undangan</button><button type="button" class="tombol tombol-garis" data-a="jeda" aria-pressed="' + !!C.kelas.jeda + '">' + (C.kelas.jeda ? "Lanjutkan permainan" : "Jeda semua gawai") + "</button></div>" + (C.kelas.jeda ? "<p><b>Permainan sedang dijeda.</b> Layar murid meminta mereka meletakkan gawai.</p>" : "") + "</div>"
      : '<div class="k-papan"><h1>Selamat datang, ' + esc(G.nama) + '</h1><p>Mulai dengan membuat kelas pertama. Kodenya langsung bisa dibagikan ke murid.</p><div><button type="button" class="tombol k-kuning" data-a="baru">Buat kelas pertama</button></div></div>') +
      '<div class="k-tab" role="tablist">' + (C ? [["pantau", "Pantau"], ["tugas", "Tugas"], ["balon", "Pembuka"], ["tka", "TKA"], ["murid", kel() ? "Kelompok" : "Murid"], ["akun", "Akun"]] : [["pantau", "Mulai"], ["akun", "Akun"]]).map(function (x) { return '<button type="button" role="tab" aria-selected="' + (tab === x[0]) + '" data-a="tab:' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
      '<div role="tabpanel">' + (tab === "akun" ? akun() : !C ? '<ol class="k-tumpuk" style="padding-left:1.2em;margin:0"><li>Buat kelas dan ambil kodenya.</li><li>Pilih gim atau MPI sebagai tugas.</li><li>Bagi kelompok, atau biarkan murid masuk dengan nomor absen masing-masing.</li><li>Pantau hasilnya di sini.</li></ol>' : tab === "tugas" ? tugas() : tab === "murid" ? murid() : tab === "tka" ? tka() : tab === "balon" ? '<div id="balon"></div>' : pantau()) + "</div>";
    if ($("#balon")) RBALON.tab($("#balon"), { kelas: C.kelas, jenjang: G.jenjang, kelompok: function () { return C ? C.murid.filter(function (m) { return m.anggota; }).length : 0; }, segar: function () { if (C && G) muatKelas().catch(galat); } });
  }

  /* ---------- tindakan ---------- */
  function cariMurid(id) { return C.murid.find(function (m) { return m.id === id; }); }
  function kls(sisa) { return "kelas/" + aktif + (sisa || ""); }
  var A = {
    tab: function (x) { tab = x; gambar(); if (x !== "akun" && x !== "balon" && C) muatKelas().catch(galat); },
    pantaukan: function (x) { lihat = x; tab = "pantau"; gambar(); scrollTo(0, 0); },
    salin: function () { RK.salin("Masuk " + C.kelas.nama + " di https://rumatika.id/kelas/#" + C.kelas.kode + " dengan kode " + C.kelas.kode + (kel() ? " dan pilih kelompokmu." : " dan nomor absenmu."), "Undangan tersalin. Tempel di grup kelas."); },
    tka: rinciTka,
    excel: function () { muatKelas().then(function () { if (C) unduhExcel(); }).catch(galat); },
    layar: function () {
      var q = qrcode(0, "M"); q.addData("https://rumatika.id/kelas/#" + C.kelas.kode); q.make();
      RK.dialog('<p>Pindai, atau buka <b>rumatika.id/kelas</b> lalu tulis kode</p><strong class="k-kode">' + esc(C.kelas.kode) + '</strong><div class="k-qr" role="img" aria-label="Kode QR halaman masuk kelas">' + q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }) + "</div><p>" + esc(C.kelas.nama) + '</p><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>', "k-layar");
    },
    baru: function () {
      var d = RK.dialog('<h2>Buat kelas</h2><form class="k-tumpuk k-isian"><div><label for="nk">Nama kelas</label><input id="nk" maxlength="40" required placeholder="Kelas VIII A" autocomplete="off"></div><div><label for="cm">Cara bermain</label><select id="cm"><option value="kelompok">Berkelompok, satu gawai per kelompok</option><option value="sendiri">Sendiri, satu gawai per murid</option></select></div><p class="kecil">Bisa diganti kapan saja.</p><label class="k-cek"><input type="checkbox" id="izin" required><span>Sekolah sudah meminta izin orang tua atau wali murid untuk memakai Mode Kelas.</span></label><p class="k-galat" role="alert" hidden></p><div class="k-baris"><button type="submit" class="tombol tombol-utama">Buat dan ambil kode</button><button type="button" class="tombol tombol-garis" data-tutup>Batal</button></div></form>');
      $("form", d).onsubmit = function (e) {
        e.preventDefault(); var b = $("button[type=submit]", d), g = $(".k-galat", d); b.disabled = true; g.hidden = true;
        RK.api("POST", "kelas", { nama: $("#nk", d).value, mode: $("#cm", d).value, izin: $("#izin", d).checked }).then(function (x) { d.close(); tab = "tugas"; lihat = ""; return muatDaftar(x.kelas.id); }).catch(function (x) { b.disabled = false; g.textContent = x.message; g.hidden = false; });
      };
    },
    nama: function () {
      var d = RK.dialog('<h2>Ganti nama kelas</h2><form class="k-tumpuk k-isian"><div><label for="nk">Nama kelas</label><input id="nk" maxlength="40" required autocomplete="off" value="' + esc(C.kelas.nama) + '"></div><div class="k-baris"><button type="submit" class="tombol tombol-utama">Simpan</button><button type="button" class="tombol tombol-garis" data-tutup>Batal</button></div></form>');
      $("form", d).onsubmit = function (e) { e.preventDefault(); RK.api("PATCH", kls(), { nama: $("#nk", d).value }).then(function () { d.close(); return muatDaftar(); }).catch(galat); };
    },
    tambah: function () {
      var fase = { SD: "B", SMP: "D", "SMA/SMK": "E" }[G.jenjang] || "D";
      var d = RK.dialog('<h2>Tambah tugas</h2><div class="k-kisi k-isian" style="grid-template-columns:1fr 1fr"><div><label for="tf">Ruang Fase</label><select id="tf">' + ["B", "C", "D", "E", "F"].map(function (f) { return '<option value="' + f + '"' + (f === fase ? " selected" : "") + ">Fase " + f + "</option>"; }).join("") + '</select></div><div><label for="tc">Cari topik</label><input id="tc" autocomplete="off" placeholder="Pythagoras"></div></div><div id="td"></div><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>');
      function isi() {
        var f = $("#tf", d).value, c = $("#tc", d).value.trim().toLowerCase();
        /* pencarian menjangkau semua fase */
        var L = Object.keys(K).map(function (id) { return K[id]; }).filter(function (k) { return c ? (k.judul + " " + k.topik).toLowerCase().indexOf(c) >= 0 : k.fase === f; });
        $("#td", d).innerHTML = L.map(function (k) {
          var ada = C.tugas.some(function (t) { return t.karya === k.id; });
          return '<div class="k-tugas"><img src="/' + esc(k.sampul) + '" alt="" loading="lazy"><div><h3>' + esc(k.judul) + '</h3><p class="kecil">Fase ' + k.fase + " · " + esc(k.topik) + (k.manual ? "" : " · " + k.misi.length + " bagian") + "</p>" +
            (k.saran ? '<p class="kecil"><b>Lengkap:</b> saran mengajar, tes awal, dan tes akhir.</p>' : k.manual ? '<p class="kecil">Murid menandai sendiri kalau sudah selesai.</p>' : "") +
            "<div>" + (ada ? '<span class="kecil">Sudah ditugaskan</span>' : '<button type="button" class="tombol tombol-utama" data-a="beri:' + k.id + '">Tugaskan</button>') + "</div></div></div>";
        }).join("") || '<p class="kecil">Tidak ada karya yang cocok.</p>';
      }
      $("#tf", d).onchange = function () { $("#tc", d).value = ""; isi(); }; $("#tc", d).oninput = isi; isi();
    },
    beri: function (id) { RK.api("POST", kls("/tugas"), { karya: id, tes: !!K[id].saran }).then(function () { var d = $("dialog[open]"); if (d) d.close(); lihat = id; return muatKelas(); }).then(function () { RK.kabar("Tugas langsung muncul di halaman murid."); }).catch(galat); },
    hapustugas: function (id) { RK.yakin("Hapus tugas ini?", "Semua hasil murid untuk " + K[id].judul + " di kelas ini ikut terhapus.", "Ya, hapus", function () { return RK.api("DELETE", kls("/tugas/" + id)).then(muatKelas); }); },
    murid: function (id) {
      var m = cariMurid(id), k = K[lihat], h = hasil(m, lihat), S = k.misi.map(function (_, i) { return i + 1; }).filter(function (i) { return sulit(h[i]); });
      var T = ["awal", "akhir"].map(function (j) { return C.tes.find(function (t) { return t.murid === id && t.karya === lihat && t.jenis === j; }); }).filter(Boolean);
      var ada = k.misi.some(function (_, i) { return h[i + 1] && h[i + 1].catatan.length; });
      var d = RK.dialog("<div><h2>" + sebut(m) + '</h2><p class="kecil">' + esc(k.judul) + (m.anggota ? "<br>Absen " + m.anggota.join(", ") : "") + "</p></div>" +
        (T.length ? "<p>" + T.map(function (t) { return "Tes " + t.jenis + ": <b>" + t.skor + "</b>"; }).join(" · ") + "</p>" : "") +
        "<div>" + k.misi.map(function (n, i) { var x = h[i + 1]; return '<div class="k-baris-data"><span>' + (i + 1) + ". " + esc(n) + '</span><span class="kecil">' + (!x ? "Belum" : !x.selesai ? "Sedang dikerjakan" : (x.keliru === null ? "Tuntas" : x.kali > 1 && x.awal !== null && x.awal !== x.keliru ? "Pertama " + x.awal + " keliru, sekarang " + x.keliru : x.keliru ? x.keliru + " keliru" : "Tanpa keliru") + (x.dibantu ? "<br>dibantu kunci" : "") + (x.oleh ? "<br>oleh absen " + x.oleh.join(", ") : "")) + "</span></div>"; }).join("") + "</div>" +
        (ada ? '<div class="k-tumpuk"><h3>Yang keliru terakhir kali</h3>' + k.misi.map(function (n, i) { var x = h[i + 1]; return x && x.catatan.length ? "<div><b>" + esc(n) + '</b><ul style="margin:4px 0 0;padding-left:1.2em">' + x.catatan.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div>" : ""; }).join("") + "</div>" : "") +
        '<form class="k-tumpuk k-isian"><div><label for="ps">Pesan untuk ' + unit() + ' ini</label><input id="ps" maxlength="200" autocomplete="off" value="' + esc(m.pesan || (S.length ? "Coba ulangi bagian " + S.join(", ") + ", ya." : "")) + '"></div><div class="k-baris"><button type="submit" class="tombol tombol-utama">Kirim pesan</button><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button><button type="button" class="tombol tombol-garis k-bahaya" data-hapus>Hapus ' + unit() + '</button></div></form>');
      /* jangan langsung memunculkan papan ketik di HP */
      d.tabIndex = -1; d.style.outline = "none"; d.focus(); d.scrollTop = 0;
      $("form", d).onsubmit = function (e) { e.preventDefault(); var p = $("#ps", d).value; RK.api("POST", "murid/" + id + "/pesan", { pesan: p }).then(function () { m.pesan = p; d.close(); RK.kabar("Pesan muncul saat murid membuka halaman kelas."); }, galat); };
      $("[data-hapus]", d).onclick = function () { d.close(); RK.yakin("Hapus " + kecil1(sebut(m)) + "?", "Semua hasil dan tes " + unit() + " ini di kelas ini ikut terhapus.", "Ya, hapus", function () { return RK.api("DELETE", "murid/" + id).then(muatKelas); }); };
    },
    pin: function (id) { var m = cariMurid(id); RK.yakin("Atur ulang PIN " + kecil1(sebut(m)) + "?", (m.anggota ? "Kelompok" : "Murid") + " ini keluar dari semua perangkat, lalu membuat PIN baru saat masuk lagi. Hasilnya tetap aman.", "Atur ulang", function () { return RK.api("POST", "murid/" + id + "/pin", {}).then(muatKelas); }); },
    hapuskelas: function () { RK.yakin("Hapus " + C.kelas.nama + "?", "Semua murid atau kelompok beserta hasilnya akan dihapus dan tidak bisa dikembalikan.", "Ya, hapus kelas", function () { return RK.api("DELETE", kls()).then(function () { tab = "pantau"; return muatDaftar(); }); }); },
    jeda: function () { var j = !C.kelas.jeda; RK.api("PATCH", kls(), { jeda: j }).then(function () { C.kelas.jeda = j ? 1 : 0; gambar(); RK.kabar(j ? "Layar murid dijeda dalam beberapa detik." : "Murid bisa bermain lagi dalam beberapa detik."); }, galat); },
    layarkelompok: function () {
      RK.dialog("<h2>Kelompok " + esc(C.kelas.nama) + '</h2><p>Satu kelompok memakai satu gawai. Kode kelas: <b>' + esc(C.kelas.kode) + '</b></p><div class="k-kel">' + baris().map(function (m) { return "<div><b>Kelompok " + (m.nomor - 100) + "</b><span>" + m.anggota.join(" · ") + "</span></div>"; }).join("") + '</div><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>', "k-layar");
    },
    atur: function () {
      var B = C.murid.filter(function (m) { return m.anggota; }), n = B.reduce(function (x, m) { return x + m.anggota.length; }, 0) || 32;
      var d = RK.dialog('<h2>Bagi kelompok</h2><form class="k-tumpuk k-isian"><div class="k-kisi" style="grid-template-columns:1fr 1fr"><div><label for="jm">Banyak murid</label><input id="jm" inputmode="numeric" maxlength="2" value="' + n + '"></div><div><label for="pk2">Anggota per kelompok</label><select id="pk2">' + [2, 3, 4, 5, 6].map(function (x) { return "<option" + (x === 4 ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div></div>" +
        '<div class="k-baris"><button type="button" class="tombol tombol-garis" data-bagi="acak">Bagi acak</button><button type="button" class="tombol tombol-garis" data-bagi="urut">Bagi urut absen</button><button type="button" class="tombol tombol-garis" data-bagi="satu">Satu layar sekelas</button></div>' +
        '<p class="kecil">Pilih <b>Satu layar sekelas</b> kalau hanya ada proyektor atau panel interaktif.</p><div class="k-tumpuk" id="daftar-kel" style="gap:10px"></div><button type="button" class="tombol tombol-garis" id="tambah-kel">Tambah kelompok</button><p class="k-galat" role="alert" hidden></p><div class="k-baris"><button type="submit" class="tombol tombol-utama">Simpan kelompok</button><button type="button" class="tombol tombol-garis" data-tutup>Batal</button></div></form>');
      var w = $("#daftar-kel", d), g = $(".k-galat", d);
      function isi(a) { w.innerHTML = a.map(function (x, i) { return '<div><label for="k' + i + '">Kelompok ' + (i + 1) + '</label><input id="k' + i + '" data-kel inputmode="text" autocomplete="off" value="' + x.join(", ") + '"></div>'; }).join(""); }
      function baca() { return Array.from(w.querySelectorAll("[data-kel]")).map(function (x) { return (x.value.match(/\d+/g) || []).map(Number); }); }
      isi(B.map(function (m) { return m.anggota; }));
      d.addEventListener("click", function (e) {
        var b = e.target.closest("[data-bagi]"); if (!b) return;
        var jm = +$("#jm", d).value, per = +$("#pk2", d).value, a = [];
        g.hidden = true;
        if (!(jm >= 1 && jm <= 60)) { g.textContent = "Banyak murid harus antara 1 dan 60."; g.hidden = false; return; }
        for (var i = 1; i <= jm; i++) a.push(i);
        if (b.dataset.bagi === "acak") for (i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
        var banyak = b.dataset.bagi === "satu" ? 1 : Math.min(20, Math.max(1, Math.round(jm / per))), K2 = [], mulai2 = 0;
        for (i = 0; i < banyak; i++) { var u = Math.floor(jm / banyak) + (i < jm % banyak ? 1 : 0); K2.push(a.slice(mulai2, mulai2 + u).sort(function (x, y) { return x - y; })); mulai2 += u; }
        isi(K2);
      });
      $("#tambah-kel", d).onclick = function () { var a = baca(); if (a.length < 20) { a.push([]); isi(a); $("#k" + (a.length - 1), d).focus(); } };
      $("form", d).onsubmit = function (e) {
        e.preventDefault(); g.hidden = true;
        var a = baca(); while (a.length && !a[a.length - 1].length) a.pop();
        var salah = a.map(function (x) { return x.filter(function (n) { return n < 1 || n > 60; }); }).reduce(function (x, y) { return x.concat(y); }, []);
        var kirim = function () { return RK.api("PUT", kls("/kelompok"), { kelompok: a }).then(muatKelas).then(function () { RK.kabar("Kelompok tersimpan."); }); };
        if (salah.length) { g.textContent = "Nomor absen harus antara 1 dan 60. Periksa: " + salah.join(", ") + "."; g.hidden = false; return; }
        if (a.length && a.length < B.length) { d.close(); RK.yakin("Kurangi menjadi " + a.length + " kelompok?", "Kelompok " + (a.length + 1) + (B.length > a.length + 1 ? " sampai " + B.length : "") + " akan dihapus beserta hasilnya.", "Ya, simpan", kirim); return; }
        kirim().then(function () { d.close(); }, function (x) { g.textContent = x.message; g.hidden = false; });
      };
    },
    biodata: function () { layarBio(true); },
    keluar: keluar,
    hapusakun: function () { RK.yakin("Hapus akun?", "Biodata, semua kelas, dan semua hasil murid Anda akan dihapus dan tidak bisa dikembalikan.", "Ya, hapus akun", function () { return RK.api("DELETE", "akun").then(function () { kosongkan(); return mulai(); }); }); }
  };
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-a]"); if (!b) return; var a = b.dataset.a.split(":"); A[a[0]](a[1]); });
  akar.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "pl") { lihat = t.value; gambar(); }
    else if (t.id === "pk") { aktif = t.value; lihat = ""; muatKelas().catch(galat); }
    else if (t.id === "mode") RK.api("PATCH", kls(), { mode: t.value }).then(muatKelas).then(function () { RK.kabar(kel() ? "Murid masuk dengan memilih kelompok." : "Murid masuk dengan nomor absen masing-masing."); }).catch(galat);
    else if (t.id === "buka") RK.api("PATCH", kls(), { terbuka: t.checked }).then(function () { C.kelas.terbuka = t.checked ? 1 : 0; RK.kabar(t.checked ? "Murid baru boleh masuk." : "Pendaftaran murid baru ditutup."); }, function (x) { t.checked = !t.checked; galat(x); });
    else if (t.dataset.tes) RK.api("POST", kls("/tugas"), { karya: t.dataset.tes, tes: t.checked }).then(muatKelas, function (x) { t.checked = !t.checked; galat(x); });
  });

  function mulai() {
    return Promise.all([RK.karya(), RK.api("GET", "awal")]).then(function (r) {
      K = r[0]; clientId = r[1].clientId;
      if (r[1].guru || r[1].calon) return terima(r[1]);
      G = null; layarMasuk();
    }).catch(function (e) { akar.innerHTML = '<div class="k-kosong"><h2>Belum tersambung</h2><p>' + esc(e.message) + '</p><button type="button" class="tombol tombol-utama" onclick="location.reload()">Muat ulang</button></div>'; });
  }
  mulai();
})();
