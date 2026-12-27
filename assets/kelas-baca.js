/*
  RUMATIKA — pembaca progres untuk Mode Kelas
  Karya yang belum memanggil RKELAS sendiri (lihat assets/kelas-lapor.js) dibaca dari progres yang
  disimpannya di localStorage. Tiap pembaca menerima isi simpanan karya dan mengembalikan satu nilai
  per misi, urut sama dengan "misi" di data/kelas.json:
    null                              belum disentuh
    { sentuh: true }                  sudah dibuka, belum tuntas
    { selesai: true, keliru, bintang, dibantu }   tuntas; keliru dan bintang boleh tidak ada
  Jika bentuk simpanan sebuah karya diubah, perbarui juga pembacanya di sini.
*/
window.RBACA = (function () {
  "use strict";
  function urut(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i) || null); return a; }
  function ada(o) { return !!o && typeof o === "object" && Object.keys(o).length > 0; }
  function bintangKeliru(k, soal) { return k <= soal / 3 ? 3 : k <= soal ? 2 : 1; }
  function jumlah(a, f) { return a.reduce(function (n, x) { return n + (f(x) || 0); }, 0); }
  function selesai(x) { return Object.assign({ selesai: true }, x); }
  function sederhana(d, sentuh, bintang) { return d ? selesai(bintang ? { bintang: bintang } : {}) : sentuh ? { sentuh: true } : null; }

  /* sekelompok soal: f(soal) -> { beres, keliru, kunci }; tuntas jika semua soal beres */
  function soal(L, f) {
    var r = L.map(function (x) { return x ? f(x) : { beres: false }; });
    if (r.length && r.every(function (x) { return x.beres; })) {
      var k = jumlah(r, function (x) { return Math.max(0, x.keliru || 0); });
      return selesai({ keliru: k, bintang: bintangKeliru(k, r.length), dibantu: r.some(function (x) { return x.kunci; }) });
    }
    return L.some(Boolean) ? { sentuh: true } : null;
  }
  function perId(o, ids, f) { return soal(ids.map(function (i) { return o && o[i]; }), f); }
  function kode(awalan, akhiran) { return awalan.map(function (a) { return akhiran.map(function (b) { return a + b; }); }); }

  /* ---------- keluarga karya dengan mesin yang sama ---------- */
  function wahana(n) { return function (s) { return urut(n, function (i) { var w = (s.w || {})[i + 1], t = w && jumlah(w.lat || [], Number); return w && sederhana(w.done, w.buka || (w.k || []).length, t >= 7 ? 3 : t >= 4 ? 2 : 1); }); }; }
  function penyusup(s) {
    return urut(6, function (i) {
      var b = (s.dek || {})[i] || [];
      if (b.length < (i === 5 ? 1 : 2)) return b.length || (s.R && s.mode === "mandiri" && s.R.d === i) ? { sentuh: true } : null;
      var im = b.reduce(function (a, x) { return a.concat(x.imp || []); }, []), p = jumlah(b, function (x) { return x.pts; }) / jumlah(b, function (x) { return x.max; });
      return selesai({ keliru: jumlah(im, function (x) { return Math.min(3, x.tu - 1) + Math.min(3, x.at - 1) + Math.min(3, x.ba - 1); }), bintang: p >= 0.85 ? 3 : p >= 0.6 ? 2 : 1, dibantu: im.some(function (x) { return x.tu > 3 || x.at > 3 || x.ba > 3; }) });
    });
  }
  function modulKado(s) {
    return urut(5, function (m) {
      var r = perId(s.dr, [m + "-0", m + "-1", m + "-2"], function (x) { return { beres: x.done, keliru: (x.n || 0) - (x.ok ? 1 : 0), kunci: !x.ok }; });
      return r || (Object.keys(s.read || {}).some(function (k) { return k.indexOf(m + "-") === 0; }) ? { sentuh: true } : null);
    });
  }
  function novelKeluarga(d) {
    var s = d.S || {};
    return urut(6, function (i) {
      var q = Object.keys(s.qs || {}).filter(function (k) { return k.length === 2 && k[0] === "abcdef"[i]; }).map(function (k) { return s.qs[k]; });
      var nilai = jumlah(q, function (x) { return x.p; });
      return sederhana((s.done || [])[i], (s.pos || [])[i] || q.length, nilai >= 7 ? 3 : nilai >= 4 ? 2 : 1);
    });
  }
  function drillModul(s) { return ["A", "B", "C", "D"].map(function (m) { return perId(s.drill, [m + 1, m + 2, m + 3], function (x) { return { beres: true, keliru: (x.t || 0) - (x.ok ? 1 : 0), kunci: !x.ok }; }) || ((s.read || {})[m] ? { sentuh: true } : null); }); }
  function pos(ids) { return function (s) { return ids.map(function (i) { var r = (s.ep || {})[i]; return r && sederhana(r.done, true, r.bintang); }); }; }
  function modulQ(n) { return function (s) { return urut(n, function (i) { var q = (((s.lat || {})[i + 1] || {}).q || []).slice(0, 3); while (q.length < 3) q.push(null); return soal(q.map(function (x) { return x && (x.att || x.done) ? x : null; }), function (x) { return { beres: x.done, keliru: x.wrong, kunci: x.kunci }; }); }); }; }
  function kapten(s) { return urut(5, function (i) { return sederhana((s.done || {})["ep" + (i + 1)]); }); }
  function jam(s) { return urut(5, function (i) { return i < 4 ? sederhana((s.materi || []).indexOf(i) >= 0) : s.skor === null || s.skor === undefined ? null : selesai({ keliru: 10 - s.skor / 10, bintang: s.skor >= 85 ? 3 : s.skor >= 60 ? 2 : 1 }); }); }
  function pasar(langkah, soalAkhir) {
    return function (d) {
      var a = langkah.map(function (n, i) { var x = (d.langkah || {})["m" + (i + 1)]; return x === undefined ? null : sederhana(x >= n - 1, true); });
      var h = ((d.LAT || {}).hasil || []), k = h.filter(function (x) { return x === false; }).length;
      a.push(h.length >= soalAkhir ? selesai({ keliru: k, bintang: k <= 1 ? 3 : k <= 4 ? 2 : 1 }) : h.length ? { sentuh: true } : null);
      return a;
    };
  }
  function kunangKunang(s) {
    var nilai = function (x) { return { beres: x.done, keliru: x.n, kunci: !x.ok }; };
    var isi = function (x) { return x && (x.n || x.done) ? x : null; };
    var malam = urut(5, function (i) {
      var m = (s.m || [])[i] || {}, l = m.lat || {};
      if (m.done) return soal([l.q0, l.q1, l.q2].map(isi), nilai) || selesai();
      return (m.k || []).some(Boolean) || ada(l) ? { sentuh: true } : null;
    });
    var u = s.uji || {}, d = [];
    for (var i = 0; i < 15; i++) d.push(isi((u.d || [])[i]));
    var uji = soal(d, nilai);
    if (!(uji && uji.selesai) && u.best) uji = selesai({ bintang: u.best >= 85 ? 3 : u.best >= 60 ? 2 : 1 });
    var g = s.gimBest || 0;
    return malam.concat([uji, g ? selesai({ bintang: g >= 17 ? 3 : g >= 11 ? 2 : 1 }) : s.gim ? { sentuh: true } : null]);
  }
  function bilikDebit(s) {
    var kunci = function (x) { return x.done && !x.ok; };
    var per = urut(4, function (i) {
      var m = (s.per || [])[i] || {}, q = Object.values(m.q || {}), k = (m.tries || 0) + jumlah(q, function (x) { return x.n; });
      return m.done ? selesai({ keliru: k, bintang: bintangKeliru(k, [5, 2, 6, 3][i]), dibantu: q.some(kunci) || ((m.tk || {}).r || []).some(function (x) { return x && kunci(x); }) }) : Object.keys(m.ok || {}).length || q.length ? { sentuh: true } : null;
    });
    var misi = urut(3, function (i) { var m = (s.mis || {})["m" + (i + 1)]; return m && (m.selesai ? selesai({ keliru: m.wrong || 0, bintang: bintangKeliru(m.wrong || 0, 3), dibantu: Object.values(m.q || {}).concat(m.w || []).some(kunci) || (m.sl || 0) >= 3 }) : { sentuh: true }); });
    var d = (s.kuis || {}).d || [], kuis = [];
    for (var i = 0; i < 10; i++) kuis.push(d[i] && (d[i].n || d[i].done) ? d[i] : null);
    return per.concat(misi, [soal(kuis, function (x) { return { beres: x.done, keliru: x.n, kunci: !x.ok }; })]);
  }
  function labRegresi(s) {
    var meja = urut(3, function (i) {
      var m = (s.meja || [])[i] || {}, q = Object.values(m.q || {}), k = (m.tries || 0) + jumlah(q, function (x) { return x.n; });
      return m.done ? selesai({ keliru: k, bintang: bintangKeliru(k, [5, 7, 5][i]), dibantu: !!m.oto || q.some(function (x) { return x.done && !x.ok; }) }) : (m.pts || []).length ? { sentuh: true } : null;
    });
    var misi = urut(3, function (i) { var m = (s.mis || {})["m" + (i + 1)]; return m && (m.selesai ? selesai({ keliru: m.wrong || 0, bintang: bintangKeliru(m.wrong || 0, 3), dibantu: Object.values(m.q || {}).some(function (x) { return x.done && !x.ok; }) }) : { sentuh: true }); });
    var d = (s.kuis || {}).d || [], kuis = [];
    for (var i = 0; i < 10; i++) kuis.push(d[i] && (d[i].n || d[i].done) ? d[i] : null);
    return meja.concat(misi, [soal(kuis, function (x) { return { beres: x.done, keliru: x.n, kunci: !x.ok }; })]);
  }
  /* museum-terkunci: coba dan nilai memakai kunci "ruang.langkah"; nilai "tim" = menyusul dengan kode pintu dari teman */
  function museum(s) {
    return urut(5, function (i) {
      if (!s.usai && (s.ruang || 0) <= i) return s.ruang === i && (s.bekal || {})[i] ? { sentuh: true } : null;
      var ids = [0, 1, 2, 3].slice(0, i ? 3 : 4).map(function (j) { return i + "." + j; }), k = jumlah(ids, function (x) { return Math.max(0, ((s.coba || {})[x] || 1) - 1); });
      return selesai({ keliru: k, bintang: bintangKeliru(k, ids.length), dibantu: ids.some(function (x) { var n = (s.nilai || {})[x]; return n === "tim" || n <= 40; }) });
    });
  }
  function peta(n, f) { return function (s) { return urut(n, function (i) { return f(s, i); }); }; }

  return {
    "museum-terkunci": museum, "langkah-penyusup": penyusup, "kunci-yang-tersisa": peta(7, function (s, i) { var b = (s.b || {})[i + 1], n = [4, 4, 4, 4, 4, 4, 5][i] * 3, t = b && jumlah(b.st || [], Number); return b && sederhana(b.done, (b.k || []).length || ((s.main || {}).n === i + 1), t >= n * .75 ? 3 : t >= n * .45 ? 2 : 1); }),
    "pelita-di-perut-gua": peta(8, function (s, i) { var b = (s.b || {})[i + 1], n = [3, 4, 4, 3, 3, 3, 3, 4][i] * 3, t = b && jumlah(b.st || [], Number); return b && sederhana(b.done, (b.k || []).length || ((s.main || {}).n === i + 1), t >= n * .75 ? 3 : t >= n * .45 ? 2 : 1); }),
    "dalang-empat-angka": peta(8, function (s, i) { var b = (s.b || {})[i + 1], n = [3, 5, 3, 3, 3, 3, 3, 7][i] * 3, t = b && jumlah(b.st || [], Number); return b && sederhana(b.done, (b.k || []).length || ((s.main || {}).n === i + 1), t >= n * .75 ? 3 : t >= n * .45 ? 2 : 1); }),
    "lekuk-guci": wahana(6), "lima-lapis-angin": wahana(5), "rel-terakhir-ke-puncak": wahana(5), "mekar-sampai-batas": wahana(6), "menara-kelereng": wahana(5), "tiga-mercusuar": wahana(5), "bianglala-tepi-laut": wahana(4),
    "lorong-waktu": peta(7, function (s, i) { var d = (s.doors || {})[i + 1], t = d && jumlah(d.stars || [], Number); return d && sederhana(d.done, ada(d.steps), t >= 7 ? 3 : t >= 4 ? 2 : 1); }),
    "bungkus-lalu-buka": modulKado, "satu-ketuk-lagi": modulKado, "struk-dari-masa-depan": modulKado,
    "lift-nenek-ke-bintang": novelKeluarga, "roti-jam-tiga-pagi": novelKeluarga, "enam-malam-di-pantai-penyu": novelKeluarga, "sehari-bersama-ayah": novelKeluarga,
    "di-bawah-garis-nol": peta(6, function (s, i) {
      var e = (s.ep || {})[i]; if (!e) return null; if (!e.done) return { sentuh: true };
      var q = Object.keys(e.hs || {}).map(function (k) { return e.hs[k]; }), b = jumlah(q, function (x) { return x.s; });
      return selesai({ keliru: jumlah(q, function (x) { return x.n - (x.x ? 0 : 1); }), bintang: b >= 12 ? 3 : b >= 8 ? 2 : 1, dibantu: q.some(function (x) { return x.x; }) });
    }),
    "pustaka-keliling": peta(6, function (s, i) {
      var e = (s.ep || {})[i]; if (!e) return null; if (!e.done) return { sentuh: true };
      var q = Object.keys(e.hs || {}).map(function (k) { return e.hs[k]; }), b = jumlah(q, function (x) { return x.s; });
      return selesai({ keliru: jumlah(q, function (x) { return x.n - (x.x ? 0 : 1); }), bintang: b >= 12 ? 3 : b >= 8 ? 2 : 1, dibantu: q.some(function (x) { return x.x; }) });
    }),
    "detektif-sampel": pos(["lat", "bakso", "taman", "kerupuk", "sepeda", "sidang"]),
    "juru-data-pasar": pos(["lat", "es", "sem", "say", "kue", "rapat"]),
    "biro-kemungkinan": peta(10, function (s, i) { var r = i < 4 ? (s.lat || {})[i + 1] : (s.misi || {})[i - 3]; return r && sederhana(r.done, true, r.bintang); }),
    "kode-gerak": peta(5, function (s, i) { var m = (s.modul || {})[i + 1]; if (!m) return null; return perId(m.lat, ["a", "b", "c"].map(function (x) { return (i + 1) + x; }), function (x) { return { beres: m.baca && !!x.status, keliru: x.coba, kunci: x.status === "kunci" }; }) || { sentuh: true }; }),
    "lingkar-taman": peta(6, function (s, i) { var z = (s.z || {})[i + 1]; return z && sederhana(z.selesai, true, z.bintang); }),
    "sudut-angin": peta(6, function (s, i) { var e = (s.ep || {})[i + 1]; return e && sederhana(e.selesai, true, e.bintang); }),
    "sama-persis-sama-bentuk": modulQ(5), "grafik-bicara": modulQ(4),
    "cetak-biru-ayah": peta(6, function (s, i) { var n = i + 1, p = s.max && s.max[n] ? s.skor[n] / s.max[n] : 0; return sederhana((s.done || {})[n], false, p >= .85 ? 3 : p >= .6 ? 2 : 1); }),
    "satu-alamat": function (d) { var s = d.S || {}; return urut(4, function (i) { return soal((((s.lat || [])[i] || {}).soal || []).map(function (x) { return x.perc || x.selesai ? x : null; }), function (x) { return { beres: x.selesai, keliru: x.keliru, kunci: x.kunci }; }); }); },
    "jejak-pola": peta(5, function (s, i) { var e = (s.ep || [])[i]; return e && sederhana(e.selesai, false, e.bintang); }),
    "dapur-seimbang": peta(5, function (s, i) { var m = (s.mod || {})[i + 1]; if (!m) return null; return perId(m.lat, ["a", "b", "c", "d"].map(function (x) { return (i + 1) + x; }), function (x) { return { beres: true, keliru: x.ok ? 0 : 1, kunci: x.key }; }) || (m.cerita || m.materi ? { sentuh: true } : null); }),
    "origami-pangkat": function (d) { return urut(8, function (i) { var m = ((d.S || {}).mod || {})[i + 1]; return m && sederhana(m.lat !== null && m.lat !== undefined, m.cerita || m.lab || m.materi, m.lat >= 85 ? 3 : m.lat >= 60 ? 2 : 1); }); },
    "akademi-sigap": function (d) { return urut(6, function (i) { var x = ((d.S || {}).sesi || {})[i + 1]; if (!x) return null; if (!x.tuntas) return { sentuh: true }; var q = (x.lat || []).filter(Boolean), k = jumlah(q, function (y) { return (y.coba || 1) - 1; }); return selesai(q.length ? { keliru: k, bintang: bintangKeliru(k, q.length) } : {}); }); },
    "piksel-tak-hingga": peta(4, function (s, i) { return sederhana((s.mdone || {})["m" + (i + 1)], ((s.read || {})["m" + (i + 1)])); }),
    "lapis-lereng": function (s) { return kode(["d1", "d2", "d3", "d4"], ["a", "b", "c"]).map(function (ids, i) { return perId(s.drill, ids, function (x) { return { beres: x.done, keliru: x.tries - (x.ok ? 1 : 0), kunci: x.done && !x.ok }; }) || ((s.read || {})["m" + (i + 1)] ? { sentuh: true } : null); }); },
    "bilik-debit": bilikDebit, "ke-mana-kunang-kunang": kunangKunang,
    "lab-regresi": labRegresi,
    "lab-anuitas": peta(3, function (s, i) { var m = (s.mis || {})["m" + (i + 1)]; return m && (m.ok ? selesai({ keliru: m.wrong || 0, bintang: bintangKeliru(m.wrong || 0, 3) }) : { sentuh: true }); }),
    "kapten-ubin": kapten, "kapten-keliling": kapten, "kalkir-cermin": drillModul, "jangka-benang": drillModul,
    "bengkel-kemas": peta(7, function (s, i) { var r = (s.st || {})[i + 1]; if (!r) return null; if (!r.done) return { sentuh: true }; var q = (r.res || []).filter(Boolean), k = jumlah(q, function (x) { return (x.att || 1) - 1; }); return selesai({ keliru: k, bintang: bintangKeliru(k, q.length || 1), dibantu: q.some(function (x) { return x.key; }) }); }),
    "simpang-kendali": function (s) { return ["A", "B", "C"].map(function (m) { return perId(s.lat, [m + 1, m + 2, m + 3], function (x) { return { beres: x.ok || x.shown, keliru: (x.tries || 0) - (x.ok ? 1 : 0), kunci: x.shown }; }) || (((s.read || {})[m] || []).some(Boolean) ? { sentuh: true } : null); }); },
    "pabrik-kemasan": function (s) { var n = (s.album || []).length; return [n >= 11 ? selesai() : n ? { sentuh: true } : null, s.best === null || s.best === undefined ? null : selesai({ bintang: s.best >= 80 ? 3 : s.best >= 60 ? 2 : 1 })]; },
    "juragan-stok": peta(5, function (s, i) { return sederhana((s.modul || {})[i + 1], (s.kartu || {})[i + 1]); }),
    "rata-rata-belum-tentu-adil": peta(4, function (s, i) { var m = (s.lat || {})[i + 1]; if (!m) return null; if (!m.selesai) return m.sesi ? { sentuh: true } : null; var k = jumlah(m.q || [], function (x) { return x.keliru; }); return selesai({ keliru: k, bintang: bintangKeliru(k, (m.q || []).length || 1), dibantu: (m.q || []).some(function (x) { return x.kunci; }) }); }),
    "panah-kendali": peta(7, function (s, i) { var m = (s.m || {})[i + 1]; return m && sederhana(m.done, true, Math.max(1, m.stars || 1)); }),
    "biro-skala": peta(4, function (s, i) { var n = [5, 5, 5, 4][i], b = 0; for (var j = 0; j < n; j++) if ((s.ch || {})[i + "-" + j]) b++; return sederhana(b === n, b); }),
    "detektif-label-jajanan": peta(3, function (s, i) { var n = i + 1, m = (s.mod || {})[n]; if (!m) return null; if (!m.selesai) return m.sesi ? { sentuh: true } : null; var q = [1, 2, 3].map(function (x) { return (s.lat || {})["m" + n + "q" + x]; }).filter(Boolean), k = jumlah(q, function (x) { return x.salah; }); return selesai({ keliru: k, bintang: bintangKeliru(k, 3), dibantu: q.some(function (x) { return x.kunci && !x.benar; }) }); }),
    "kota-seribu-cara": peta(18, function (s, i) { var b = (s.bin || [])[i]; return b >= 0 ? selesai({ keliru: 3 - b, bintang: Math.max(1, b) }) : null; }),
    "lab-penggaris-neraca": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "kurir-kilat": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "satu-yang-berbohong": function (s) {
      return urut(7, function (i) {
        if (i === 6) return s.tamat ? selesai({ keliru: (s.kl || {}).sidang || 0, bintang: bintangKeliru((s.kl || {}).sidang || 0, 2) }) : (s.kl || {}).sidang ? { sentuh: true } : null;
        var r = (s.R || {})[["neraca", "kode", "foto", "brankas", "tangki", "pintu"][i]]; if (!r) return null;
        var k = (r.sr || 0) + (r.s0 || 0), h = (r.h1 || 0) + (r.h2 || 0) + (r.h0 || 0);
        return r.p2 ? selesai({ keliru: k, bintang: k + h === 0 ? 3 : k + h <= 2 ? 2 : 1, dibantu: h > 0 }) : r["in"] ? { sentuh: true } : null;
      });
    },
    "benteng-perkalian": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }); },
    "jembatan-bilangan": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }); },
    "duel-kartu-perkalian": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }); },
    "pasar-buah-kecil": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "galeri-segi-banyak": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "tenun-pola": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "survei-kelas": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "gudang-ribuan": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "bagi-rata": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "kebun-larik": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "arsitek-kota-balok": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "bengkel-kain-nenek-sum": function (s) { return urut(5, function (i) { var m = (s.mod || [])[i]; return m && (m.done ? selesai({ keliru: m.salah || 0, bintang: m.bintang || 1 }) : m.s ? { sentuh: true } : null); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: Math.round(10 - s.terbaik / 10), bintang: s.terbaik >= 85 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "pasar-diskon": function (s) { return urut(5, function (i) { var L = (s.lv || [])[i]; return L ? selesai({ keliru: L.salah || 0, bintang: L.bintang, dibantu: !!L.kunci }) : s.kini && s.kini.l === i ? { sentuh: true } : null; }); },
    "satu-nilai-tiga-wajah": function (s) { return urut(5, function (i) { return sederhana((s.tuntas || [])[i], (s.langkah || [])[i]); }).concat([s.terbaik === null || s.terbaik === undefined ? (s.lat && s.lat.i ? { sentuh: true } : null) : selesai({ keliru: 10 - s.terbaik / 10, bintang: s.terbaik >= 80 ? 3 : s.terbaik >= 60 ? 2 : 1 })]); },
    "dapur-kue-nusantara": pasar([5, 3, 5, 6, 5, 6], 12), "pasar-malam-bilangan": pasar([4, 4, 5, 6, 4], 10),
    "resep-rahasia-x": peta(5, function (s, i) { var h = (s.hari || [])[i]; return h && sederhana(h.done, h.maks); }),
    "maket-taman-kota": peta(6, function (s, i) { var L = (s.latihan || {})[i + 1]; if (!L) return null; if (!L.selesai) return L.sesi ? { sentuh: true } : null; var k = jumlah(L.soal || [], function (x) { return x.keliru; }); return selesai({ keliru: k, bintang: bintangKeliru(k, (L.soal || []).length || 1), dibantu: (L.soal || []).some(function (x) { return x.kunci; }) }); }),
    "titik-puncak": function (s) { return ["m1", "m2", "m3", "m4"].map(function (m) { var x = (s.modul || {})[m]; return x && sederhana(x.tuntas, x.sesi); }).concat(["b1", "b2", "b3", "b4", "b5", "b6"].map(function (b) { var x = (s.gim || {})[b]; return x && sederhana(x.selesai, x.coba, x.bintang); })); },
    "escape-room-statistik": peta(5, function (s, i) { return sederhana((s.done || {})[i + 1], (s.unlocked || {})[i + 1] && s.aktif); }),
    "meja-redaksi": peta(8, function (s, i) { var h = (s.hasil || [])[i]; if (!h || !h.tuntas) return s.naskah === i && s.nama ? { sentuh: true } : null; var k = jumlah((h.tahap || []).filter(Boolean), function (t) { return Math.max(0, (t.coba || 1) - 1); }); return selesai({ keliru: k, bintang: bintangKeliru(k, (h.tahap || []).length || 1) }); }),
    "konsultan-muda": peta(11, function (s, i) { var b = (s.bintang || [])[i]; return b >= 0 ? selesai({ keliru: 3 - b, bintang: Math.max(1, b) }) : null; }),
    "pulau-senja": peta(9, function (s, i) { return sederhana((s.done || 0) > i, s.done === i && s.playerName); }),
    "ragam-susun": peta(4, function (s, i) { var r = (s.quiz || {})[i]; if (!r) return null; if (!r.done) return { sentuh: true }; var q = Object.values(r.items || {}), k = jumlah(q, function (x) { return x.salah; }); return selesai({ keliru: k, bintang: bintangKeliru(k, 3), dibantu: q.some(function (x) { return x.kunci; }) }); }),
    "lab-trigonometri": peta(4, function (s, i) { return sederhana((s.selesai || {})[i + 1]); }),
    "sonar-teluk": peta(6, function (s, i) { var m = (s.misi || {})[i + 1]; return m && sederhana(m.done, true, Math.max(1, m.stars || 1)); }),
    "jadwal-kereta": jam, "jam-ajaib": jam,
    "jaring-andal": peta(7, function (s, i) { var m = (s.prog || [])[i]; return m && sederhana(m.done, true, Math.max(1, m.stars || 1)); }),
    "potong-pas": peta(7, function (s, i) { var t = (s.tiket || [])[i]; return t && selesai({ keliru: t.salah || 0, bintang: Math.max(1, t.bintang || 1), dibantu: !!t.kunciDipakai }); }),
    "power-core": peta(7, function (s, i) { var m = (s.missionStats || {})[i]; return (s.done || []).indexOf(i) >= 0 ? selesai(m ? { keliru: m.wrong || 0, bintang: m.accuracy >= 85 ? 3 : m.accuracy >= 60 ? 2 : 1 } : {}) : null; }),
    "delapan-sudut-kota": function (d) { return urut(8, function (i) { var h = ((d.MAJU || {}).hasil || {})[i + 1]; return h ? selesai({ bintang: Math.max(1, h.bintang || 1) }) : null; }); },
    "misteri-transaksi": function (d) { return urut(8, function (i) { var r = ((d.S || {}).rekam || [])[i]; if (!r) return null; var k = (r.pola || 0) + (r.baris || 0) + (r.nilai || 0) + (r.pelaku || 0); return selesai({ keliru: k, bintang: bintangKeliru(k, 3) }); }); },
    "brankas-menara-pola": function (d) { return urut(5, function (i) { var r = ((d.S || {}).rekam || [])[i]; return r ? selesai({ keliru: r.coba || 0, bintang: r.coba ? (r.coba <= 2 ? 2 : 1) : 3 }) : null; }); },
    "warisan-cicilan": function (s) { return [["m", 7], ["e", 5], ["e2", 4], ["e3", 5]].map(function (x) { var n = (s[x[0]] || []).length; return sederhana(n >= x[1], n); }); },
    "bendahara-baru": peta(8, function (s, i) { if (i < 5 || i === 7) { var e = (s.e0 || [])[i === 7 ? 5 : i]; return e && sederhana(e.done, true, e.sc >= 2 ? 3 : e.sc >= 1 ? 2 : 1); } var d = ((s.ep || {})[i - 4] || {}).done || {}, n = Object.keys(d).filter(function (k) { return d[k]; }).length; return sederhana(n >= (i === 5 ? 5 : 4), n); })
  };
})();
