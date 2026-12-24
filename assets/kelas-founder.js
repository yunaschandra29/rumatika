/* RUMATIKA — Dasbor Founder Mode Kelas (/kelas/founder/). Kelas CSS berawalan "f-" ada di kelas.css. */
(function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, akar = $("#k-akar"), K = {}, D = null;
  var prov = "", sebar = "kab", cari = "", tahap = "", semuaGuru = false, BATAS = 10;
  var BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var SEBAR = {
    kab: { nama: "Kabupaten/kota", ambil: function (g) { return g.kab; } },
    kec: { nama: "Kecamatan", ambil: function (g) { return g.kec + ", " + g.kab; } },
    jenjang: { nama: "Jenjang", ambil: function (g) { return g.jenjang; }, urut: ["SD", "SMP", "SMA/SMK"] },
    usia: { nama: "Usia", ambil: function (g) { return g.usia; }, urut: ["Di bawah 25", "25–34", "35–44", "45–54", "55 ke atas"] }
  };
  /* tahap terakhir yang sudah dicapai guru */
  var TAHAP = [["kelas", "Belum membuat kelas"], ["tugas", "Belum memberi tugas"], ["murid", "Menunggu murid masuk"], ["aktif", "Sudah berjalan"]];
  function tahapGuru(g) { return g.murid ? 3 : !g.kelas ? 0 : !g.karya.length ? 1 : 2; }

  function angka(n) { return Number(n).toLocaleString("id-ID"); }
  function rata(a, b) { return (a / b).toLocaleString("id-ID", { maximumFractionDigits: 1 }); }
  function tanggal(t, bulan) { return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: bulan || "long", year: "numeric" }); }
  function jumlah(G, k) { return G.reduce(function (n, g) { return n + g[k]; }, 0); }
  function hitung(a, f) { var o = {}; a.forEach(function (x) { [].concat(f(x)).forEach(function (k) { o[k] = (o[k] || 0) + 1; }); }); return o; }
  function urutkan(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (x, y) { return y[1] - x[1] || x[0].localeCompare(y[0], "id"); }); }
  function rekap(G) {
    return { guru: G.length, sekolah: new Set(G.map(function (g) { return (g.unit + "|" + g.kab).toLowerCase(); })).size, kelas: jumlah(G, "kelas"), murid: jumlah(G, "murid") };
  }
  function saring() { return D.guru.filter(function (g) { return !prov || g.prov === prov; }); }
  function kosong(t) { return '<p class="f-belum">' + t + "</p>"; }
  function garis(nilai, maks) { return '<span class="f-garis"><u style="width:' + (maks ? nilai / maks * 100 : 0) + '%"></u></span>'; }
  function baris(nama, nilai, maks, teks) {
    return '<li><span class="f-nama">' + esc(nama) + "</span><b>" + (teks || angka(nilai)) + "</b>" + garis(nilai, maks) + "</li>";
  }
  function kartu(id, judul, lebar, ket) {
    return '<section class="k-kotak f-' + lebar + '" aria-labelledby="fj-' + id + '"><div class="f-kepala"><h2 id="fj-' + id + '">' + judul + "</h2>" + (ket ? '<span class="kecil">' + ket + "</span>" : "") + '</div><div id="f-' + id + '"></div></section>';
  }

  function angkaUtama(G) {
    var R = rekap(G), baru = G.filter(function (g) { return Date.now() - g.dibuat < 30 * 864e5; }).length, kab = Object.keys(hitung(G, SEBAR.kab.ambil)).length;
    var ket = {
      guru: baru ? baru + " mendaftar dalam 30 hari" : "Belum ada yang baru dalam 30 hari",
      sekolah: kab ? "di " + kab + " kabupaten/kota" : "",
      kelas: R.guru ? "rata-rata " + rata(R.kelas, R.guru) + " per guru" : "",
      murid: !R.murid ? "Belum ada yang masuk" : R.kelas ? "rata-rata " + rata(R.murid, R.kelas) + " per kelas" : ""
    };
    $("#f-angka").innerHTML = ["guru", "sekolah", "kelas", "murid"].map(function (x) {
      return "<div><b>" + angka(R[x]) + "</b><strong>" + x + "</strong><span>" + ket[x] + "</span></div>";
    }).join("");
  }

  /* bulan tanpa murid tetap digambar supaya jaraknya jujur */
  function deretBulan() {
    var isi = {}, kini = new Date(), n = kini.getFullYear() * 12 + kini.getMonth(), awal = n, a = [];
    D.bulan.forEach(function (b) { var p = b.bulan.split("-"), i = p[0] * 12 + (p[1] - 1); isi[i] = b.murid; awal = Math.min(awal, i); n = Math.max(n, i); });
    for (var i = Math.max(n - 11, Math.min(awal, n - 5)); i <= n; i++) a.push({ nama: BLN[i % 12], tahun: Math.floor(i / 12), murid: isi[i] || 0, awalTahun: i % 12 === 0 });
    return a;
  }
  function grafikBulan() {
    var a = deretBulan(), m = Math.max.apply(null, a.map(function (b) { return b.murid; }));
    $("#f-bulan").innerHTML = !D.bulan.length ? kosong("Grafik muncul setelah ada murid yang masuk ke kelas.") :
      '<ol class="f-bulan">' + a.map(function (b) {
        return "<li" + (b.murid ? "" : ' class="f-nol"') + "><div><b>" + angka(b.murid) + '</b><u style="height:' + (m ? b.murid / m * 86 : 0) + '%"></u></div><span>' + b.nama + (b.awalTahun ? "<br>" + b.tahun : "") + "</span></li>";
      }).join("") + '</ol><p class="kecil">Bulan ini masih berjalan. Sejak awal: ' + angka(D.total.murid) + " murid di " + angka(D.total.kelas) + " kelas, termasuk kelas yang sudah dihapus.</p>";
  }

  function langkah(G) {
    var L = [["Mendaftar", G.length], ["Membuat kelas", G.filter(function (g) { return g.kelas; }).length], ["Memberi tugas", G.filter(function (g) { return g.karya.length; }).length], ["Muridnya sudah masuk", G.filter(function (g) { return g.murid; }).length]];
    var t = [0, 1, 2].map(function (i) { return [i, G.filter(function (g) { return tahapGuru(g) === i; }).length]; }).sort(function (x, y) { return y[1] - x[1]; })[0];
    $("#f-langkah").innerHTML = '<ol class="f-daftar">' + L.map(function (x) { return baris(x[0], x[1], G.length); }).join("") + "</ol>" +
      (t[1] ? '<p class="f-tindak">' + t[1] + " guru " + ["belum membuat kelas", "sudah punya kelas, tetapi belum memberi tugas", "sudah memberi tugas, tetapi muridnya belum masuk"][t[0]] + '. <button type="button" class="tautan-tombol" data-tahap="' + t[0] + '">Lihat gurunya</button></p>' : "");
  }

  function sebaran(G) {
    var s = SEBAR[sebar], o = hitung(G, s.ambil), a = s.urut ? s.urut.map(function (k) { return [k, o[k] || 0]; }) : urutkan(o), m = Math.max.apply(null, [1].concat(a.map(function (x) { return x[1]; })));
    var sisa = a.slice(7);
    $("#f-sebar").innerHTML = '<div class="f-pilih" role="group" aria-label="Kelompokkan guru menurut">' + Object.keys(SEBAR).map(function (k) { return '<button type="button" data-sebar="' + k + '" aria-pressed="' + (k === sebar) + '">' + SEBAR[k].nama + "</button>"; }).join("") + "</div>" +
      '<ul class="f-daftar">' + a.slice(0, 7).map(function (x) { return baris(x[0], x[1], m); }).join("") + "</ul>" +
      (sisa.length ? '<p class="kecil">Ditambah ' + sisa.length + " " + s.nama.toLowerCase() + " lain dengan " + sisa.reduce(function (n, x) { return n + x[1]; }, 0) + " guru.</p>" : "");
  }

  function karyaTeratas(G) {
    var a = urutkan(hitung(G, function (g) { return g.karya; })), m = a.length ? a[0][1] : 1;
    $("#f-karya").innerHTML = a.length ? '<ol class="f-karya">' + a.slice(0, 6).map(function (x) {
      var k = K[x[0]];
      return "<li>" + (k && k.sampul ? '<img src="/' + esc(k.sampul) + '" alt="" width="96" height="54" loading="lazy">' : "<i></i>") + '<span class="f-nama">' + esc(k ? k.judul : x[0]) + "</span><b>" + x[1] + " guru</b>" + garis(x[1], m) + "</li>";
    }).join("") + '</ol><p class="kecil">' + a.length + " karya sudah pernah ditugaskan.</p>" : kosong("Muncul setelah ada guru yang memberi tugas.");
  }

  function misiSulit() {
    var S = D.misi.filter(function (m) { return m.selesai >= 5 && m.sulit && K[m.karya]; }).sort(function (a, b) { return b.sulit / b.selesai - a.sulit / a.selesai; }).slice(0, 5);
    $("#f-misi").innerHTML = S.length ? '<ol class="f-daftar">' + S.map(function (m) {
      var p = Math.round(m.sulit / m.selesai * 100);
      return '<li><span class="f-nama">' + esc(K[m.karya].misi[m.misi - 1]) + "<small>" + esc(K[m.karya].judul) + "</small></span><b>" + p + "%<small>dari " + angka(m.selesai) + " murid</small></b>" + garis(p, 100) + "</li>";
    }).join("") + '</ol><p class="kecil">Persentase murid yang banyak keliru atau dibantu kunci. Hanya misi yang dituntaskan minimal 5 murid.</p>' : kosong("Muncul setelah ada misi yang dituntaskan minimal 5 murid.");
  }

  function tes() {
    $("#f-tes").innerHTML = D.tes.length ? '<p class="f-ket"><span class="f-awal">Tes awal</span><span class="f-akhir">Tes akhir</span></p><ul class="f-tes">' + D.tes.map(function (t) {
      var a = Math.round(t.awal), b = Math.round(t.akhir), s = b - a;
      return '<li><span class="f-nama">' + esc(K[t.karya] ? K[t.karya].judul : t.karya) + "<small>" + angka(t.murid) + " murid mengerjakan keduanya</small></span><b>" + a + " → " + b + "<small>" + (s > 0 ? "naik " + s : s < 0 ? "turun " + -s : "tetap") + '</small></b><span class="f-rel" aria-hidden="true"><u style="left:' + Math.min(a, b) + "%;width:" + Math.abs(s) + '%"></u><i class="f-t-awal" style="left:' + a + '%"></i><i class="f-t-akhir" style="left:' + b + '%"></i></span></li>';
    }).join("") + '</ul><p class="f-skala kecil" aria-hidden="true"><span>0</span><span>50</span><span>100</span></p>' : kosong("Muncul setelah ada murid yang mengerjakan tes awal dan tes akhir.");
  }

  function daftarGuru() {
    var q = cari.trim().toLowerCase(), S = saring(), G = S.filter(function (g) {
      return (tahap === "" || tahapGuru(g) === +tahap) && (!q || [g.nama, g.unit, g.kec, g.kab].join(" ").toLowerCase().indexOf(q) >= 0);
    }), T = semuaGuru ? G : G.slice(0, BATAS);
    $("#f-guru").innerHTML = (G.length ? '<table class="f-tabel"><thead><tr><th>Guru</th><th>Wilayah</th><th>Bergabung</th><th class="f-n">Kelas</th><th class="f-n">Murid</th><th>Status</th></tr></thead><tbody>' + T.map(function (g) {
      var t = tahapGuru(g);
      return "<tr><td><b>" + esc(g.nama) + "</b><small>" + esc(g.unit) + " · " + esc(g.jenjang) + "</small></td><td>" + esc(g.kec) + "<small>" + esc(g.kab) + "</small></td><td>" + tanggal(g.dibuat, "short") + '</td><td class="f-n" data-l="kelas">' + angka(g.kelas) + '</td><td class="f-n" data-l="murid">' + angka(g.murid) + '</td><td><span class="f-status f-s' + t + '">' + TAHAP[t][1] + "</span></td></tr>";
    }).join("") + "</tbody></table>" : kosong("Tidak ada guru yang cocok. Ubah kata pencarian atau statusnya.")) +
      (G.length > T.length ? '<button type="button" class="tombol tombol-garis" data-semua>Tampilkan semua ' + G.length + " guru</button>" : "");
    $("#f-jumlah").textContent = G.length === S.length ? S.length + " guru" : G.length + " dari " + S.length + " guru";
  }

  /* ---------- pengunjung dan Toko (30 hari, semua wilayah; lihat worker/toko.js) ---------- */
  var ASAL = { mgmp: "MGMP", wa: "WhatsApp", ig: "Instagram", yt: "YouTube", fb: "Facebook", tiktok: "TikTok", google: "Google", situs: "Halaman lain di Rumatika", langsung: "Langsung atau tidak diketahui", lain: "Situs lain" };
  function persen(a, b) { return b ? (a / b * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + "%" : "0%"; }
  function kerangkaToko() {
    return '<div class="f-kisi">' + kartu("harian", "Pengunjung situs per hari", "lebar", "30 hari terakhir") + kartu("corong", "Dari pengunjung ke tombol Beli", "sempit", "30 hari terakhir") +
      kartu("produk", "Produk Toko paling diminati", "lebar", "30 hari terakhir") + kartu("asal", "Asal pengunjung Toko", "sempit", "30 hari terakhir") + "</div>";
  }
  function tokoFounder() {
    var T = D.toko, H = T.harian, m = Math.max.apply(null, H.map(function (h) { return h.kunjungan; })), n = H.reduce(function (s, h) { return s + h.kunjungan; }, 0);
    function tgl(h) { var p = h.split("-"); return +p[2] + " " + BLN[p[1] - 1]; }
    var ramai = H.reduce(function (a, b) { return b.kunjungan > a.kunjungan ? b : a; });
    $("#f-harian").innerHTML = m ? '<ol class="f-bulan f-hari">' + H.map(function (h, i) {
      return '<li title="' + tgl(h.hari) + ": " + angka(h.kunjungan) + '"><div><u style="height:' + h.kunjungan / m * 100 + '%"></u></div><span><span class="f-samar">' + tgl(h.hari) + ": " + angka(h.kunjungan) + " kunjungan</span>" + (i % 7 === 1 ? '<i aria-hidden="true">' + tgl(h.hari) + "</i>" : "") + "</span></li>";
    }).join("") + '</ol><p class="kecil">Paling ramai ' + tgl(ramai.hari) + ": " + angka(m) + " kunjungan. Hari ini " + angka(H[H.length - 1].kunjungan) + " dan masih berjalan. Satu orang bisa dihitung lebih dari sekali.</p>" : kosong("Muncul setelah ada kunjungan.");
    $("#f-corong").innerHTML = '<ol class="f-daftar">' + baris("Kunjungan situs", n, n) + baris("Membuka Toko", T.buka, Math.max(n, T.buka)) + baris("Menekan tombol produk", T.klik, Math.max(n, T.buka)) + "</ol>" +
      '<p class="f-tindak">' + (T.buka ? persen(T.klik, T.buka) + " pengunjung Toko menekan tombol produk. " : "Belum ada kunjungan Toko yang tercatat. ") + "Jumlah yang terjual dilihat di UTAS.</p>";
    var P = T.barang.map(function (b) { return [b.nama, b.beli + b.minat, b]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], "id"); }).slice(0, 8);
    $("#f-produk").innerHTML = P.length ? '<ol class="f-daftar">' + P.map(function (x) {
      return '<li><span class="f-nama">' + esc(x[0]) + "<small>" + [x[2].beli ? angka(x[2].beli) + " ke halaman bayar" : "", x[2].minat ? angka(x[2].minat) + " saat belum dijual" : ""].filter(Boolean).join(" · ") + "</small></span><b>" + angka(x[1]) + " klik</b>" + garis(x[1], P[0][1]) + "</li>";
    }).join("") + "</ol>" : kosong("Muncul setelah ada yang menekan tombol produk.");
    var A = T.dari.slice().sort(function (a, b) { return b.jumlah - a.jumlah; });
    $("#f-asal").innerHTML = (A.length ? '<ol class="f-daftar">' + A.map(function (a) { return baris(ASAL[a.asal] || a.asal, a.jumlah, A[0].jumlah); }).join("") + "</ol>" : kosong("Muncul setelah ada yang membuka Toko.")) +
      '<p class="kecil">Supaya asalnya tercatat, bagikan tautan rumatika.id/toko/?dari=mgmp. Ganti mgmp dengan wa, ig, yt, fb, atau tiktok sesuai tempatnya.</p>';
  }

  function isi() {
    var G = saring();
    angkaUtama(G); langkah(G); sebaran(G); karyaTeratas(G); daftarGuru();
  }

  function salinRekap() {
    var R = rekap(saring());
    var t = "Per " + tanggal(Date.now()) + ", Mode Kelas Rumatika dipakai " + R.guru + " guru dari " + R.sekolah + " sekolah" + (prov ? " di " + prov : "") + ", dengan " + R.kelas + " kelas dan " + R.murid + " murid.";
    if (!prov) D.tes.forEach(function (x) { if (K[x.karya]) t += " Pada " + K[x.karya].judul + ", rata-rata " + x.murid + " murid berubah dari " + Math.round(x.awal) + " (tes awal) menjadi " + Math.round(x.akhir) + " (tes akhir)."; });
    RK.salin(t, "Rekap tersalin.");
  }

  function kerangka() {
    var P = Array.from(new Set(D.guru.map(function (g) { return g.prov; }))).sort();
    var atas = '<div class="k-papan f-atas"><div class="f-judul"><div><h1>Dasbor Founder</h1><p>Pemakaian Mode Kelas per ' + tanggal(Date.now()) + "</p></div>" +
      (D.guru.length ? '<div class="f-alat"><select class="k-pilih" id="f-prov" aria-label="Pilih provinsi"><option value="">Semua provinsi</option>' + P.map(function (p) { return "<option>" + esc(p) + "</option>"; }).join("") + '</select><button type="button" class="tombol k-kuning" id="f-rekap">Salin rekap untuk naskah lomba</button></div>' : "") + '</div><div class="f-angka" id="f-angka"></div></div>';
    if (!D.guru.length) {
      akar.innerHTML = atas + '<div class="k-kosong" style="margin-top:20px"><h2>Belum ada guru yang mendaftar</h2><p>Bagikan halaman Kelas kepada rekan guru. Rekapnya muncul di sini begitu ada yang mendaftar.</p><a class="tombol tombol-utama" href="/kelas/">Buka halaman Kelas</a></div>' + kerangkaToko();
      angkaUtama([]); return tokoFounder();
    }
    akar.innerHTML = atas + '<div class="f-kisi">' +
      kartu("bulan", "Murid aktif per bulan", "lebar", "Semua wilayah") + kartu("langkah", "Langkah guru", "sempit") +
      kartu("karya", "Karya paling sering ditugaskan", "lebar") + kartu("sebar", "Sebaran guru", "sempit") +
      kartu("misi", "Misi tersulit", "separuh", "Semua wilayah") + kartu("tes", "Tes awal dan tes akhir", "separuh", "Semua wilayah") +
      '<section class="k-kotak f-penuh" aria-labelledby="fj-guru"><div class="f-kepala"><h2 id="fj-guru" tabindex="-1">Daftar guru</h2><span class="kecil" id="f-jumlah" role="status"></span></div>' +
      '<div class="f-saring"><input type="search" class="k-pilih" id="f-cari" placeholder="Cari nama, sekolah, atau wilayah" aria-label="Cari guru"><select class="k-pilih" id="f-tahap" aria-label="Pilih status"><option value="">Semua status</option>' + TAHAP.map(function (t, i) { return '<option value="' + i + '">' + t[1] + "</option>"; }).join("") + "</select></div>" +
      '<div id="f-guru"></div><p class="kecil">Hasil tiap murid tidak ditampilkan di sini. Hanya gurunya yang bisa melihat.</p></section></div>' + kerangkaToko();
    $("#f-prov").onchange = function () { prov = this.value; semuaGuru = false; isi(); };
    $("#f-rekap").onclick = salinRekap;
    $("#f-cari").oninput = function () { cari = this.value; semuaGuru = false; daftarGuru(); };
    $("#f-tahap").onchange = function () { tahap = this.value; semuaGuru = false; daftarGuru(); };
    $(".f-kisi").onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.sebar) { sebar = b.dataset.sebar; sebaran(saring()); $('[data-sebar="' + sebar + '"]').focus(); }
      else if (b.dataset.tahap) {
        tahap = b.dataset.tahap; cari = ""; semuaGuru = false; $("#f-tahap").value = tahap; $("#f-cari").value = ""; daftarGuru();
        $("#fj-guru").focus({ preventScroll: true }); $("#fj-guru").scrollIntoView({ block: "start" });
      } else if ("semua" in b.dataset) { semuaGuru = true; daftarGuru(); $("#fj-guru").focus({ preventScroll: true }); }
    };
    grafikBulan(); misiSulit(); tes(); isi(); tokoFounder();
  }

  Promise.all([RK.karya(), RK.api("GET", "founder")]).then(function (r) { K = r[0]; D = r[1];
    try { localStorage.setItem("rumatika:founder", "1"); } catch (e) { /* abaikan */ }   /* klik Founder di Toko tidak ikut dihitung */
    kerangka(); }, function (e) {
    akar.innerHTML = '<div class="k-kosong"><h2>Khusus Founder</h2><p>' + esc(e.message) + '</p><a class="tombol tombol-utama" href="/kelas/guru/">Ke halaman masuk</a></div>';
  });
})();
