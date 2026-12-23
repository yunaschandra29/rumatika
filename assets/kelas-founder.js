/* RUMATIKA — Dasbor Founder Mode Kelas (/kelas/founder/) */
(function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, akar = $("#k-akar"), K = {}, D = null, prov = "";
  var BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  function hitung(a, f) { var o = {}; a.forEach(function (x) { [].concat(f(x)).forEach(function (k) { o[k] = (o[k] || 0) + 1; }); }); return o; }
  function batang(o, sat) {
    var a = Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 10), m = a.length ? a[0][1] : 1;
    return a.length ? '<div class="k-batang">' + a.map(function (x) { return '<div><div class="k-jd"><span>' + esc(x[0]) + "</span><b>" + x[1] + sat + '</b></div><div class="k-g"><u style="width:' + x[1] / m * 100 + '%"></u></div></div>'; }).join("") + "</div>" : '<p class="kecil">Belum ada data.</p>';
  }
  function jumlah(G, k) { return G.reduce(function (n, g) { return n + g[k]; }, 0); }
  function rekap(G) {
    return { guru: G.length, sekolah: new Set(G.map(function (g) { return (g.unit + "|" + g.kab).toLowerCase(); })).size, kelas: jumlah(G, "kelas"), murid: jumlah(G, "murid") };
  }
  function gambar() {
    var G = D.guru.filter(function (g) { return !prov || g.prov === prov; }), R = rekap(G);
    var P = Array.from(new Set(D.guru.map(function (g) { return g.prov; }))).sort(), mb = Math.max.apply(null, [1].concat(D.bulan.map(function (b) { return b.murid; })));
    var S = D.misi.filter(function (m) { return m.selesai >= 5 && m.sulit && K[m.karya]; }).sort(function (a, b) { return b.sulit / b.selesai - a.sulit / a.selesai; }).slice(0, 5);
    akar.innerHTML = '<div class="k-papan"><div class="k-baris" style="justify-content:space-between"><h1>Pemakai Mode Kelas</h1><select class="k-pilih" id="fp" style="max-width:300px" aria-label="Pilih provinsi"><option value="">Semua provinsi</option>' + P.map(function (p) { return "<option" + (p === prov ? " selected" : "") + ">" + esc(p) + "</option>"; }).join("") + "</select></div>" +
      '<div class="k-angka">' + ["guru", "sekolah", "kelas", "murid"].map(function (x) { return "<div><b>" + R[x] + "</b><span>" + x + "</span></div>"; }).join("") + '</div><div><button type="button" class="tombol k-kuning" id="rekap">Salin rekap untuk naskah lomba</button></div></div>' +
      '<div class="k-dua"><div><h3>Murid aktif per bulan, semua wilayah</h3>' + (D.bulan.length ? '<div class="k-bulan">' + D.bulan.map(function (b) { return "<div><b>" + b.murid + '</b><u style="height:' + b.murid / mb * 130 + 'px"></u><span>' + BLN[+b.bulan.slice(5) - 1] + "</span></div>"; }).join("") + "</div>" : '<p class="kecil">Belum ada murid yang masuk.</p>') + '<p class="kecil" style="margin-top:10px">Sejak awal: ' + D.total.murid + " murid di " + D.total.kelas + " kelas, termasuk kelas yang sudah dihapus.</p></div>" +
      "<div><h3>Guru per kabupaten/kota</h3>" + batang(hitung(G, function (g) { return g.kab; }), " guru") + "</div><div><h3>Guru per kecamatan</h3>" + batang(hitung(G, function (g) { return g.kec + ", " + g.kab; }), " guru") + "</div>" +
      "<div><h3>Karya yang paling sering ditugaskan</h3>" + batang(hitung(G, function (g) { return g.karya.map(function (k) { return K[k] ? K[k].judul : k; }); }), " guru") + "</div>" +
      "<div><h3>Misi tersulit, semua wilayah</h3>" + (S.length ? '<div class="k-batang" style="--w:#FFD240">' + S.map(function (m) { var p = Math.round(m.sulit / m.selesai * 100); return '<div><div class="k-jd"><span>' + esc(K[m.karya].misi[m.misi - 1]) + "</span><b>" + p + '%</b></div><div class="k-g"><u style="width:' + p + '%"></u></div></div>'; }).join("") + '</div><p class="kecil" style="margin-top:10px">Persentase murid yang banyak keliru atau dibantu kunci, dari misi yang sudah dituntaskan minimal 5 murid.</p>' : '<p class="kecil">Muncul setelah ada misi yang dituntaskan minimal 5 murid.</p>') + "</div>" +
      "<div><h3>Tes awal dan tes akhir, semua wilayah</h3>" + (D.tes.length ? D.tes.map(function (t) { return '<div class="k-baris-data"><span>' + esc(K[t.karya] ? K[t.karya].judul : t.karya) + '<br><span class="kecil">' + t.murid + " murid mengerjakan keduanya</span></span><b>" + Math.round(t.awal) + " → " + Math.round(t.akhir) + "</b></div>"; }).join("") : '<p class="kecil">Belum ada murid yang mengerjakan kedua tes.</p>') + "</div>" +
      "<div><h3>Guru per jenjang</h3>" + batang(hitung(G, function (g) { return g.jenjang; }), " guru") + "</div><div><h3>Guru per rentang usia</h3>" + batang(hitung(G, function (g) { return g.usia; }), " guru") + "</div></div>" +
      '<section class="k-seksi"><h2>Daftar guru</h2><div>' + (G.map(function (g) { return '<div class="k-baris-data"><span><b>' + esc(g.nama) + '</b><br><span class="kecil">' + esc(g.unit) + "<br>" + esc(g.kec) + ", " + esc(g.kab) + '</span></span><span class="kecil">' + g.kelas + " kelas<br>" + g.murid + " murid</span></div>"; }).join("") || '<p class="kecil">Belum ada guru yang mendaftar.</p>') + '</div><p class="kecil">Hasil tiap murid tidak ditampilkan di sini. Hanya gurunya yang bisa melihat.</p></section>';
    $("#fp").onchange = function () { prov = this.value; gambar(); };
    $("#rekap").onclick = function () {
      var t = "Per " + new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) + ", Mode Kelas Rumatika dipakai " + R.guru + " guru dari " + R.sekolah + " sekolah" + (prov ? " di " + prov : "") + ", dengan " + R.kelas + " kelas dan " + R.murid + " murid.";
      if (!prov) D.tes.forEach(function (x) { if (K[x.karya]) t += " Pada " + K[x.karya].judul + ", rata-rata " + x.murid + " murid berubah dari " + Math.round(x.awal) + " (tes awal) menjadi " + Math.round(x.akhir) + " (tes akhir)."; });
      RK.salin(t, "Rekap tersalin.");
    };
  }
  Promise.all([RK.karya(), RK.api("GET", "founder")]).then(function (r) { K = r[0]; D = r[1]; gambar(); }, function (e) {
    akar.innerHTML = '<div class="k-kosong"><h2>Khusus Founder</h2><p>' + esc(e.message) + '</p><a class="tombol tombol-utama" href="/kelas/guru/">Ke halaman masuk</a></div>';
  });
})();
