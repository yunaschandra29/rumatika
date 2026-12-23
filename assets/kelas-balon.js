/* RUMATIKA — Balon Kelas, gim pembuka di Mode Kelas.
   RBALON.tab: isi tab Pembuka di halaman guru; RBALON.panggung: layar kelas; RBALON.murid: layar gawai.
   Aturan nilai dan soal ada di worker/balon.js dan worker/balon-soal.js. */
window.RBALON = (function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, PUNCAK = 2400, HURUF = "ABCD";
  var WARNA = ["#FFD240", "#E4572E", "#FFFFFF", "#D6336C", "#7FE0C3", "#8E5BE8", "#F28C28", "#57B846"];
  /* ketinggian sebenarnya, supaya "1.000 m" punya makna */
  var TANDA = [[132, "Monas"], [768, "Kota Bandung"], [2084, "Gunung Tangkuban Parahu"], [2329, "Gunung Bromo"]];
  var tenang = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function m(x) { return String(x).replace(/\B(?=(\d{3})+$)/g, ".") + " m"; }

  function gambarBalon(warna, label) {
    return '<svg viewBox="0 0 64 92" aria-hidden="true"><path d="M27 66 26 77M37 66l1 11" stroke="#0F1E45" stroke-width="1.6"/><path class="b-api" d="M32 60c5 6 5 9 5 11a5 5 0 0 1-10 0c0-2 0-5 5-11Z" fill="#FFF3B0" stroke="#F28C28" stroke-width="1.5"/>' +
      '<path d="M32 2c18 0 29 13 29 29 0 15-14 27-21 35H24C17 58 3 46 3 31 3 15 14 2 32 2Z" fill="' + warna + '" stroke="#0F1E45" stroke-width="2"/><path d="M32 2c9 8 12 20 12 30 0 14-5 26-8 34h-8c-3-8-8-20-8-34 0-10 3-22 12-30Z" fill="#0F1E45" opacity=".16"/>' +
      '<rect x="24" y="76" width="16" height="12" rx="3" fill="#9A6434" stroke="#0F1E45" stroke-width="2"/>' +
      (label === "" ? "" : '<g class="b-no"><circle cx="32" cy="30" r="14.5" fill="#fff" stroke="#0F1E45" stroke-width="1.5"/><text x="32" y="37" text-anchor="middle" font-size="19" font-weight="800" fill="#0F1E45">' + esc(label) + "</text></g>") + "</svg>";
  }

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
    naik: function () { [392, 440, 494, 587, 659, 784].forEach(function (f, i) { nada(f, i * .16, .28, "sine"); }); },
    juara: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { nada(f, i * .15, i === 5 ? .9 : .26); }); }
  };

  /* hitungan mundur bersama; sisa dihitung dari jawaban server supaya jam gawai yang salah tidak berpengaruh */
  function jam() {
    var habis = 0, lama = 1;
    return { pasang: function (d) { habis = performance.now() + d.sisa; lama = d.durasi * 1000; }, sisa: function () { return habis - performance.now(); }, bagian: function () { return Math.max(0, Math.min(1, (habis - performance.now()) / lama)); } };
  }
  var tabelNilai = '<table class="b-nilai"><thead><tr><td></td><th>Benar</th><th>Keliru</th></tr></thead><tbody><tr><th>Yakin</th><td>naik 400 m</td><td>tidak naik</td></tr><tr><th>Masih ragu</th><td>naik 300 m</td><td>naik 100 m</td></tr></tbody></table>';

  /* ==================== guru: tab Pembuka ==================== */
  /* x: { kelas: {id, nama, kode, mode}, terdaftar: banyak kelompok/murid, segar(): muat ulang data kelas } */
  function dasar(x) { return "kelas/" + x.kelas.id + "/balon"; }
  function tab(el, x) {
    el.innerHTML = '<p class="kecil" role="status">Memuat…</p>';
    return RK.api("GET", dasar(x)).then(function (d) {
      if (!el.isConnected) return;
      var kunci = "rumatika:balon:" + x.kelas.id, ingat = {}, jalan = d.riwayat.find(function (r) { return r.tahap !== "selesai"; }), R = d.riwayat.filter(function (r) { return r.tahap === "selesai"; });
      try { ingat = JSON.parse(localStorage.getItem(kunci) || "{}"); } catch (e) { /* abaikan */ }
      var topik = ingat.topik || "7-1", durasi = ingat.durasi || 60, terbaik = R.reduce(function (n, r) { return Math.max(n, r.rata || 0); }, 0);
      el.innerHTML = '<div class="b-intro"><div class="b-intro-langit" aria-hidden="true"><span>' + gambarBalon(WARNA[0], "1") + "</span><span>" + gambarBalon(WARNA[1], "2") + "</span><span>" + gambarBalon(WARNA[4], "3") + '</span></div><div class="k-tumpuk"><h2>Balon Kelas</h2><p>Buka pelajaran dengan 5 soal, sekitar 5 sampai 7 menit. Jawaban yang benar menaikkan balon, dan Anda langsung melihat kekeliruan yang perlu dibahas.</p>' +
        (jalan ? '<div class="k-saran"><p><b>Ada permainan yang belum selesai:</b> ' + esc(jalan.judul) + '</p><div><button type="button" class="tombol tombol-garis" data-b="lanjut">Lanjutkan</button></div></div>' : "") +
        '<form class="k-tumpuk k-isian"><div><label for="b-topik">Materi pembuka</label><select id="b-topik">' + ["VII", "VIII", "IX"].map(function (k) { return '<optgroup label="Kelas ' + k + '">' + d.topik.filter(function (t) { return t.kelas === k; }).map(function (t) { return '<option value="' + t.id + '"' + (t.id === topik ? " selected" : "") + ">" + esc(t.judul) + "</option>"; }).join("") + "</optgroup>"; }).join("") + '</select><p class="kecil" style="margin-top:6px">Pilih materi pertemuan lalu, atau prasyarat materi hari ini.</p></div>' +
        '<div><label for="b-durasi">Waktu per soal</label><select id="b-durasi">' + [30, 45, 60, 90].map(function (n) { return '<option value="' + n + '"' + (n === durasi ? " selected" : "") + ">" + n + " detik</option>"; }).join("") + '</select></div><div><button type="submit" class="tombol tombol-utama">Siapkan di layar kelas</button></div></form></div></div>' +
        (R.length ? '<section class="k-seksi"><h2>Pembuka sebelumnya</h2><p class="kecil">Rekor kelas ini: rata-rata ' + m(terbaik) + ".</p><div>" + R.map(function (r) { return '<div class="k-baris-data"><span><b>' + esc(r.judul) + '</b><br><span class="kecil">' + new Date(r.dibuat).toLocaleDateString("id-ID", { day: "numeric", month: "long" }) + " · rata-rata " + m(r.rata || 0) + '</span></span><button type="button" class="tombol tombol-garis" data-b="rekap" data-id="' + r.id + '">Lihat rekap</button></div>'; }).join("") + "</div></section>" : "");
      $("form", el).onsubmit = function (e) {
        e.preventDefault();
        var b = $("button[type=submit]", el), t = $("#b-topik", el).value, n = +$("#b-durasi", el).value;
        try { localStorage.setItem(kunci, JSON.stringify({ topik: t, durasi: n })); } catch (err) { /* abaikan */ }
        b.disabled = true; layarPenuh();
        RK.api("POST", dasar(x), { topik: t, durasi: n }).then(function (s) { b.disabled = false; panggung(x, s, el); }, function (err) { b.disabled = false; RK.kabar(err.message); });
      };
      el.onclick = function (e) {
        var b = e.target.closest("[data-b]"); if (!b) return;
        if (b.dataset.b === "lanjut") { layarPenuh(); buka(jalan.id, function (s) { panggung(x, s, el); }); }
        if (b.dataset.b === "rekap") buka(b.dataset.id, function (s) { rekap(x, s, el); });
      };
      function buka(id, lalu) { RK.api("GET", dasar(x) + "/" + id).then(lalu, function (err) { RK.kabar(err.message); }); }
    }, function (e) { if (el.isConnected) el.innerHTML = '<div class="k-kosong"><p>' + esc(e.message) + "</p></div>"; });
  }
  function layarPenuh() { var h = document.documentElement; if (h.requestFullscreen && !document.fullscreenElement) h.requestFullscreen().catch(function () { /* tetap bisa dipakai */ }); }

  function persenBenar(q) { var n = q.sebar.reduce(function (a, b) { return a + b; }, 0); return n ? q.sebar[q.k] / n : 1; }
  function soalTersulit(R) { var a = R.map(function (q, i) { return { q: q, i: i, p: persenBenar(q) }; }).filter(function (x) { return x.p < 1; }).sort(function (a, b) { return a.p - b.p || b.q.yakinKeliru - a.q.yakinKeliru; }); return a[0]; }
  function unit(x) { return x.kelas.mode === "kelompok" ? "kelompok" : "murid"; }
  function rekap(x, s, el) {
    var d = RK.dialog("<div><h2>" + esc(s.judul) + '</h2><p class="kecil">Rata-rata kelas ' + m(s.rata || 0) + " · " + s.ikut.length + " " + unit(x) + " ikut</p></div>" + s.rekap.map(function (q, i) {
      var n = q.sebar.reduce(function (a, b) { return a + b; }, 0);
      return '<div class="b-rekap"><p><b>' + (i + 1) + ". " + esc(q.t) + '</b></p><p class="kecil">Jawaban: ' + esc(q.o[q.k]) + " · benar " + q.sebar[q.k] + " dari " + n + (q.yakinKeliru ? " · yakin tetapi keliru " + q.yakinKeliru : "") + "</p>" + (q.utama >= 0 ? '<p class="kecil"><b>' + esc(q.o[q.utama]) + "</b> dipilih " + q.sebar[q.utama] + ". " + esc(q.s[q.utama]) + "</p>" : "") + "</div>";
    }).join("") + '<div class="k-baris"><button type="button" class="tombol tombol-garis" data-tutup>Tutup</button><button type="button" class="tombol tombol-garis k-bahaya" data-hapus>Hapus</button></div>');
    d.scrollTop = 0;
    $("[data-hapus]", d).onclick = function () { d.close(); RK.yakin("Hapus rekap ini?", "Jawaban " + unit(x) + " pada permainan ini ikut terhapus.", "Ya, hapus", function () { return RK.api("DELETE", dasar(x) + "/" + s.id).then(function () { return tab(el, x); }); }); };
  }

  /* ==================== guru: panggung ==================== */
  function panggung(x, s, tabEl) {
    var kel = x.kelas.mode === "kelompok", J = jam(), tutup = false, sibuk = false, narik = false, urut = 0, tanda = "", detikLalu = 0, lengkap = 0, naik = {}, banyakIkut = -1;
    var pg = document.createElement("div");
    pg.className = "b-pg"; pg.setAttribute("role", "dialog"); pg.setAttribute("aria-label", "Balon Kelas");
    pg.innerHTML = '<div class="b-langit" aria-hidden="true"><i class="b-awan" style="left:58%;bottom:34%"></i><i class="b-awan" style="left:84%;bottom:56%;scale:.7"></i><i class="b-awan" style="left:50%;bottom:78%;scale:.85"></i>' +
      '<div class="b-bukit"></div><div class="b-ruang">' + TANDA.map(function (t) { return '<u style="--h:' + t[0] / PUNCAK + '"><span>' + t[1] + " " + m(t[0]) + "</span></u>"; }).join("") + '<div class="b-lintasan"></div></div></div><section class="b-kartu"></section>' +
      '<div class="b-alat"><button type="button" data-p="suara">Suara: nyala</button><button type="button" data-p="tutup">Tutup</button></div>';
    document.body.appendChild(pg); document.documentElement.style.overflow = "hidden";
    var kartu = $(".b-kartu", pg), lintas = $(".b-lintasan", pg);

    function sebut(a) { return kel ? "Kelompok " + (a.nomor - 100) : "No. " + a.nomor; }
    function nomor(a) { return kel ? a.nomor - 100 : a.nomor; }
    /* bermain sendiri: hanya lima teratas yang diberi nomor, supaya yang tertinggal tidak dipermalukan */
    function berlabel() {
      if (kel || s.tahap === "lobi") return function () { return true; };
      var atas = s.ikut.map(function (a) { return s.tinggi[a.id]; }).sort(function (a, b) { return b - a; }), batas = Math.max(1, atas[4] || 1);
      return function (a) { return s.tinggi[a.id] >= batas; };
    }
    function langit() {
      var n = s.ikut.length, ada = {}, lab = berlabel();
      lintas.style.setProperty("--n", Math.max(n, 1));
      s.ikut.forEach(function (a, i) {
        var b = naik[a.id];
        if (!b) {
          b = naik[a.id] = document.createElement("div"); b.className = "b-balon";
          b.innerHTML = "<div>" + gambarBalon(WARNA[(nomor(a) - 1) % 8], nomor(a)) + "<em></em></div>"; b.style.setProperty("--d", -(i * .7 % 4) + "s"); lintas.appendChild(b);
        }
        ada[a.id] = 1;
        b.style.setProperty("--i", i); b.style.setProperty("--h", s.tinggi[a.id] / PUNCAK);
        b.classList.toggle("b-siap", s.tahap === "soal" && s.terjawab.indexOf(a.id) >= 0);
        b.classList.toggle("b-samar", !lab(a));
        $("em", b).textContent = s.no && s.tahap !== "soal" && (kel || n <= 12) && lab(a) ? m(s.tinggi[a.id]) : "";
      });
      Object.keys(naik).forEach(function (id) { if (!ada[id]) { naik[id].remove(); delete naik[id]; } });
    }
    function pilihan(q, isi) { return '<ol class="b-pilihan">' + q.o.map(function (o, i) { return '<li class="' + (isi ? (i === q.k ? "b-benar" : "") : "") + '"><b>' + HURUF[i] + "</b><span>" + esc(o) + "</span>" + (isi ? isi(i) : "") + "</li>"; }).join("") + "</ol>"; }
    function tombol(aksi, teks, kelas) { return '<button type="button" class="tombol ' + (kelas || "tombol-utama") + '" data-p="' + aksi + '">' + teks + "</button>"; }

    var LAYAR = {
      lobi: function () {
        var q = qrcode(0, "M"); q.addData("https://rumatika.id/kelas/#" + x.kelas.kode); q.make();
        return '<p class="b-alis">' + esc(x.kelas.nama) + " · " + esc(s.judul) + '</p><h1>Balon Kelas</h1><div class="b-masuk"><div class="k-qr" role="img" aria-label="Kode QR halaman masuk kelas">' + q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + '</div><div><p>Buka <b>rumatika.id/kelas</b>, kodenya</p><strong class="b-kode">' + esc(x.kelas.kode) + '</strong><p class="kecil">Yang sudah masuk kelas akan bergabung sendiri dalam beberapa detik.</p></div></div>' +
          tabelNilai + '<p>Ragu itu wajar, jadi jujur saja. Soal terakhir bernilai dua kali.</p><div class="b-kaki"><p class="b-hitung" role="status"></p><div class="k-baris">' + tombol("buka", "Terbangkan") + tombol("tinjau", "Tinjau soal dan kunci", "tombol-garis") + "</div></div>";
      },
      soal: function () {
        return '<div class="b-kepala"><p class="b-alis">Soal ' + s.no + " dari " + s.n + (s.no === s.n ? " · bernilai dua kali" : "") + '</p><strong class="b-detik" role="timer"></strong></div><div class="b-waktu"><i></i></div><h2 class="b-tanya">' + esc(s.soal.t) + "</h2>" + pilihan(s.soal) + '<div class="b-kaki"><p class="b-hitung" role="status"></p>' + tombol("bahas", "Tutup dan bahas", "tombol-garis") + "</div>";
      },
      hasil: function () {
        var q = s.soal, n = q.sebar.reduce(function (a, b) { return a + b; }, 0);
        return '<p class="b-alis">Pembahasan soal ' + s.no + '</p><h2 class="b-tanya b-kecil">' + esc(q.t) + "</h2>" + pilihan(q, function (i) { return '<em><i style="width:' + (n ? q.sebar[i] / n * 100 : 0) + '%"></i></em><strong>' + q.sebar[i] + "</strong>"; }) +
          "<p><b>Jawaban " + HURUF[q.k] + ".</b> " + esc(q.a) + "</p>" +
          (q.utama >= 0 ? '<div class="k-saran"><p><b>Kekeliruan yang perlu dibahas: ' + HURUF[q.utama] + ".</b> " + esc(q.s[q.utama]) + "</p>" + (q.yakinKeliru ? "<p>" + q.yakinKeliru + " " + unit(x) + " yakin, padahal keliru. Beri waktu untuk membahasnya.</p>" : "") + "</div>" : n ? "<p>Semua yang menjawab benar.</p>" : "<p>Belum ada yang menjawab soal ini.</p>") +
          '<div class="b-kaki">' + (s.no < s.n ? tombol("buka", s.no + 1 === s.n ? "Soal terakhir" : "Soal berikutnya") : tombol("selesai", "Lihat hasil akhir")) + "</div>";
      },
      selesai: function () {
        var H = s.ikut.map(function (a) { return s.tinggi[a.id]; }).filter(function (h, i, a) { return h > 0 && a.indexOf(h) === i; }).sort(function (a, b) { return b - a; }).slice(0, 3);
        var lewat = TANDA.filter(function (t) { return t[0] <= s.rata; }).pop(), t = soalTersulit(s.rekap);
        return '<p class="b-alis">' + esc(s.judul) + '</p><h1>Terbang tertinggi</h1><ol class="b-juara">' + (H.map(function (h) { var A = s.ikut.filter(function (a) { return s.tinggi[a.id] === h; }); return "<li><span>" + (A.length > 5 ? A.length + " " + unit(x) : A.map(sebut).join(", ")) + "</span><strong>" + m(h) + "</strong></li>"; }).join("") || "<li><span>Belum ada balon yang naik.</span></li>") + "</ol>" +
          "<p><b>Rata-rata kelas " + m(s.rata) + (lewat ? "</b>, sudah melewati ketinggian " + lewat[1] + " (" + m(lewat[0]) + ")." : "</b>.") + (s.rekor === null || !s.rata ? "" : s.rata > s.rekor ? " <b>Rekor baru kelas ini!</b>" : " Rekor kelas ini " + m(s.rekor) + ".") + "</p>" +
          (t ? '<div class="k-saran"><h3>Bahas sebelum lanjut: soal ' + (t.i + 1) + "</h3><p>" + esc(t.q.t) + " <b>" + esc(t.q.o[t.q.k]) + "</b></p><p>" + (t.q.utama >= 0 ? esc(t.q.s[t.q.utama]) : "") + "</p></div>" : "<p>Semua jawaban benar. Kelas siap masuk ke materi baru.</p>") +
          '<div class="b-kaki"><div class="k-baris">' + tombol("jeda", "Selesai, letakkan gawai") + tombol("tutup", "Selesai", "tombol-garis") + "</div></div>";
      }
    };
    function hitung() {
      var h = $(".b-hitung", kartu); if (!h) return;
      var n = s.ikut.length;
      if (s.tahap === "lobi") { h.innerHTML = "<b>" + n + (kel && x.terdaftar ? " dari " + x.terdaftar : "") + "</b> " + unit(x) + " siap terbang"; $('[data-p="buka"]', kartu).disabled = !n; }
      else h.innerHTML = "<b>" + s.terjawab.length + " dari " + n + "</b> " + unit(x) + " sudah menjawab";
    }
    function gambar(baru) {
      if (tutup) return;
      var t0 = s.tahap + s.no; s = baru; if (s.tahap === "soal") J.pasang(s);
      var t = s.tahap + s.no;
      if (t !== tanda) {
        tanda = t; lengkap = 0; detikLalu = 0; pg.dataset.tahap = s.tahap;
        kartu.innerHTML = LAYAR[s.tahap](); kartu.scrollTop = 0;
        if (s.tahap === "soal") SUARA.buka(); else if (s.tahap === "hasil" && t0 !== t) SUARA.naik(); else if (s.tahap === "selesai" && t0 !== t) { SUARA.juara(); kertas(); }
      }
      if (s.tahap === "lobi" && banyakIkut >= 0 && s.ikut.length > banyakIkut) SUARA.gabung();
      banyakIkut = s.ikut.length;
      hitung(); langit();
    }
    function kertas() {
      if (tenang) return;
      var k = document.createElement("div"); k.className = "b-kertas"; k.setAttribute("aria-hidden", "true");
      for (var i = 0, h = ""; i < 46; i++) h += '<i style="left:' + Math.random() * 100 + "%;background:" + WARNA[i % 8] + ";animation-delay:" + (Math.random() * 1.6).toFixed(2) + "s;animation-duration:" + (2.6 + Math.random() * 2).toFixed(2) + 's"></i>';
      k.innerHTML = h; pg.appendChild(k); setTimeout(function () { k.remove(); }, 6500);
    }
    function alamat() { return dasar(x) + "/" + s.id; }
    function aksi(a) {
      if (sibuk) return; sibuk = true; urut++;
      RK.api("POST", alamat(), { aksi: a, no: s.no }).then(gambar, function (e) { RK.kabar(e.message); }).then(function () { sibuk = false; });
    }
    var tarik = setInterval(function () {
      if (sibuk || narik || document.hidden || s.tahap === "selesai") return;
      narik = true; var u = urut;
      /* jawaban yang diminta sebelum guru menekan tombol sudah basi, jadi diabaikan */
      RK.api("GET", alamat()).then(function (d) { if (u === urut) gambar(d); }, function (e) { if (e.status === 404 || e.status === 401) { RK.kabar(e.message); selesai(); } }).then(function () { narik = false; });
    }, 1500);
    var detak = setInterval(function () {
      if (s.tahap !== "soal") return;
      var d = Math.max(0, Math.ceil(J.sisa() / 1000)), el = $(".b-detik", kartu);
      if (el) { el.textContent = d; el.classList.toggle("b-genting", d <= 10); $(".b-waktu i", kartu).style.width = J.bagian() * 100 + "%"; }
      if (d !== detikLalu) { detikLalu = d; if (d <= 5 && d > 0) SUARA.detik(); }
      /* ditutup sendiri: semua sudah menjawab, atau waktunya habis (dengan jeda untuk jawaban yang masih di jalan) */
      if (s.ikut.length && s.terjawab.length >= s.ikut.length) { lengkap = lengkap || performance.now(); } else lengkap = 0;
      if (!sibuk && (J.sisa() < -1200 || (lengkap && performance.now() - lengkap > 1200))) aksi("bahas");
    }, 200);
    function selesai() {
      if (tutup) return; tutup = true;
      clearInterval(tarik); clearInterval(detak); pg.remove(); document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", kunci);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { /* abaikan */ });
      if (x.segar) x.segar(); if (tabEl && tabEl.isConnected) tab(tabEl, x);
    }
    var P = {
      buka: function () { aksi("buka"); }, bahas: function () { aksi("bahas"); }, selesai: function () { aksi("selesai"); },
      suara: function (b) { bisu = !bisu; b.textContent = "Suara: " + (bisu ? "mati" : "nyala"); },
      jeda: function () { RK.api("PATCH", "kelas/" + x.kelas.id, { jeda: true }).then(function () { selesai(); RK.kabar("Layar murid meminta gawai diletakkan."); }, function (e) { RK.kabar(e.message); }); },
      tutup: function () {
        if (s.tahap === "selesai") return selesai();
        RK.yakin("Hentikan permainan?", "Jawaban yang sudah masuk pada permainan ini akan dihapus.", "Ya, hentikan", function () { return RK.api("DELETE", alamat()).then(selesai); });
      },
      tinjau: function () {
        var d = RK.dialog('<h2>Tinjau soal</h2><p class="kecil">Kuncinya terlihat di sini. Matikan dulu tampilan proyektor bila murid sudah di kelas.</p><div id="b-tinjau" class="k-tumpuk"></div><div class="k-baris"><button type="button" class="tombol tombol-utama" data-tutup>Pakai soal ini</button><button type="button" class="tombol tombol-garis" id="b-acak">Ganti angkanya</button></div>');
        function isi() { $("#b-tinjau", d).innerHTML = s.tinjau.map(function (q, i) { return '<div class="b-rekap"><p><b>' + (i + 1) + ". " + esc(q.t) + '</b></p><p class="kecil">' + q.o.map(function (o, j) { return (j === q.k ? "<b>" : "") + HURUF[j] + ". " + esc(o) + (j === q.k ? " (benar)</b>" : ""); }).join(" · ") + "</p></div>"; }).join(""); }
        isi();
        $("#b-acak", d).onclick = function () { var b = this; b.disabled = true; urut++; RK.api("POST", alamat(), { aksi: "acak" }).then(function (r) { gambar(r); isi(); }, function (e) { RK.kabar(e.message); }).then(function () { b.disabled = false; }); };
      }
    };
    pg.addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b) P[b.dataset.p](b); });
    /* tombol spasi atau panah kanan dari remot presentasi */
    function kunci(e) {
      if ([" ", "ArrowRight", "PageDown"].indexOf(e.key) < 0 || $("dialog[open]") || (e.key === " " && e.target.tagName === "BUTTON")) return;
      var b = $('.b-kaki [data-p="buka"], .b-kaki [data-p="bahas"], .b-kaki [data-p="selesai"]', kartu);
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
    document.addEventListener("keydown", kunci);
    gambar(s);
    return { tutup: selesai };
  }

  /* ==================== murid ==================== */
  /* x: { id, token, nama: "Kelompok 3" / "Nomor 7", nomor, kelompok, peran(no), akar?, tutup() } */
  function murid(x) {
    var el = document.createElement("div"), s = null, J = jam(), tanda = "", pilih = -1, sibuk = false, urut = 0, mati = false, tunda, warna = WARNA[(x.nomor - 1) % 8];
    el.className = "b-hp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Balon Kelas");
    el.innerHTML = '<div class="b-hp-isi"></div>'; (x.akar || document.body).appendChild(el);
    var isi = $(".b-hp-isi", el);
    function balon() { return '<div class="b-hp-balon">' + gambarBalon(warna, x.nomor) + "</div>"; }
    function tutup(p) { if (mati) return; mati = true; clearTimeout(tunda); clearInterval(detak); el.remove(); if (p) RK.kabar(p); if (x.tutup) x.tutup(); }

    function lobi() { isi.innerHTML = balon() + "<h1>" + esc(x.nama) + ' siap terbang</h1><p>Lihat layar kelas. Gim dimulai oleh gurumu.</p><div class="b-hp-kartu">' + tabelNilai + "<p>" + (x.kelompok ? "Diskusikan dulu, lalu jujur soal keyakinan kelompokmu." : "Jujur saja soal keyakinanmu.") + " Cepat atau lambat menjawab tidak memengaruhi nilai.</p></div>"; }
    function terkirim() { isi.innerHTML = kepala() + balon() + "<h1>" + (s.jawab ? "Jawaban " + HURUF[s.jawab.pilih] + " terkirim" : "Waktunya habis") + "</h1><p>" + (s.jawab ? (s.jawab.yakin ? "Kamu yakin." : "Kamu masih ragu.") + " Sambil menunggu, periksa lagi hitunganmu." : "Tidak apa-apa, ikuti pembahasannya di layar kelas.") + "</p>"; }
    function kepala() { return '<div class="b-kepala"><p class="b-alis">Soal ' + s.no + " dari " + s.n + (s.no === s.n ? " · nilai dua kali" : "") + '</p><strong class="b-detik" role="timer"></strong></div><div class="b-waktu"><i></i></div>'; }
    function soal() {
      var p = x.peran && x.peran(s.no); pilih = -1;
      isi.innerHTML = kepala() + (p ? '<p class="b-peran">' + esc(p) + "</p>" : "") + '<div class="b-hp-kartu"><h2 class="b-tanya">' + esc(s.soal.t) + '</h2><div class="b-tombol">' + s.soal.o.map(function (o, i) { return '<button type="button" data-o="' + i + '" aria-pressed="false"><b>' + HURUF[i] + "</b><span>" + esc(o) + "</span></button>"; }).join("") + '</div></div><div class="b-yakin" hidden><p><b>Seberapa yakin?</b></p><div><button type="button" data-y="1">Yakin<small>benar naik ' + 400 * kali() + " m<br>keliru tidak naik</small></button><button type=\"button\" data-y=\"0\">Masih ragu<small>benar naik " + 300 * kali() + " m<br>keliru naik " + 100 * kali() + " m</small></button></div></div>";
    }
    function kali() { return s.no === s.n ? 2 : 1; }
    function hasil() {
      var q = s.soal, j = s.jawab, ok = j && j.pilih === q.k;
      isi.innerHTML = balon() + "<h1>" + (q.naik ? "Naik " + m(q.naik) : ok ? "Benar" : "Belum naik") + "</h1><p>" + (!j ? "Kamu belum sempat menjawab." : ok ? "Jawabanmu benar." : j.yakin ? "Tadi yakin, ternyata keliru. Cari tahu sebabnya, ya." : "Jawabannya keliru, tetapi kamu jujur masih ragu.") + '</p><div class="b-hp-kartu"><p>Jawaban yang benar: <b>' + HURUF[q.k] + ". " + esc(q.o[q.k]) + "</b></p><p>" + esc(q.a) + '</p></div><p>Tinggi balonmu sekarang <b>' + m(s.tinggi) + "</b></p>";
      $(".b-hp-balon", isi).classList.toggle("b-melonjak", !!q.naik);
    }
    function akhir() {
      var t = TANDA.filter(function (a) { return a[0] <= s.tinggi; }).pop();
      isi.innerHTML = balon() + "<h1>" + m(s.tinggi) + "</h1><p>" + (t ? "Balonmu sudah melewati ketinggian " + t[1] + " (" + m(t[0]) + ")." : "Balonmu masih dekat tanah. Pembahasan tadi bekal untuk terbang berikutnya.") + '</p><button type="button" class="tombol k-kuning" data-y="tutup">Kembali ke kelas</button>';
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

  return { tab: tab, panggung: panggung, murid: murid };
})();
