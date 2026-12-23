/* RUMATIKA — halaman murid Mode Kelas (/kelas/) */
(function () {
  "use strict";
  var $ = RK.$, esc = RK.esc, akar = $("#k-akar"), KUNCI = "rumatika:kelas", K = {}, D = null, kode = "";

  function sesi() { try { return JSON.parse(localStorage.getItem(KUNCI) || "null"); } catch (e) { return null; } }

  /* Satu perangkat bisa dipakai bergantian: progres gim tiap pemakai disimpan terpisah.
     "umum" = progres di luar kelas. */
  function tukarProgres(dari, ke) {
    if (dari === ke) return;
    Object.keys(K).forEach(function (id) {
      K[id].kunci.forEach(function (k) {
        var awalan = KUNCI + ":simpan:", lama = localStorage.getItem(k), baru = localStorage.getItem(awalan + ke + ":" + k);
        if (lama !== null) localStorage.setItem(awalan + dari + ":" + k, lama); else localStorage.removeItem(awalan + dari + ":" + k);
        if (baru !== null) localStorage.setItem(k, baru); else localStorage.removeItem(k);
      });
    });
  }
  function lepas() { var s = sesi(); if (s) tukarProgres(s.id, "umum"); localStorage.removeItem(KUNCI); D = null; aturJeda(0); }

  function kirimForm(f, kerja) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var g = $(".k-galat", f), b = $("button[type=submit]", f);
      g.hidden = true; b.disabled = true;
      kerja().catch(function (x) { g.textContent = x.message; g.hidden = false; }).then(function () { b.disabled = false; });
    };
  }

  /* gerbang: pilih masuk sebagai guru atau murid */
  function gerbang() {
    var satu = function (j, ke, judul, teks) { return '<a class="k-pilihan" href="' + ke + '" data-pintu="' + j + '">' + RK.pintu(j) + "<b>" + judul + "</b><span>" + teks + "</span></a>"; };
    akar.innerHTML = '<div class="k-gerbang"><h1>Siapa yang mau masuk?</h1><div class="k-dinding">' +
      satu("guru", "/kelas/guru/", "Saya guru", "Buat kelas dan pantau hasil murid") + satu("murid", "#murid", "Saya murid", "Masuk dengan kode dari gurumu") + "</div></div>";
  }
  akar.addEventListener("click", function (e) {
    var a = e.target.closest("[data-pintu]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault(); if ($(".k-buka", akar)) return;
    a.classList.add("k-buka");
    setTimeout(function () { a.classList.remove("k-buka"); location.href = a.getAttribute("href"); }, 480);
  });
  function dariAlamat() {
    var m = /^#([A-Za-z]+-\d{3})$/.exec(location.hash);
    if (m) { kode = m[1].toUpperCase(); return RK.api("POST", "m/masuk", { kode: kode }).then(pilihMasuk, layarKode); }
    if (location.hash === "#murid") layarKode(); else gerbang();
    return Promise.resolve();
  }
  addEventListener("hashchange", function () { if (!sesi()) { dariAlamat(); scrollTo(0, 0); } });

  function layarKode() {
    if (location.hash !== "#murid") history.replaceState(null, "", location.pathname + "#murid");
    akar.innerHTML = RK.ruang("murid", "Halo! Mau belajar apa hari ini?", "Tulis kode kelas dari gurumu, lalu masuk.",
      '<form class="k-tumpuk k-isian"><div><label for="ik">Kode kelas</label><input class="k-besar k-kode-isi" id="ik" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="TENDA-123" required></div>' +
      '<p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Lanjut</button></form>' +
      '<p class="kecil">Kodenya ada di layar kelas atau di pesan gurumu. <a href="/kelas/">Bukan murid?</a></p>');
    $("#ik").value = kode;
    kirimForm($("form", akar), function () {
      return RK.api("POST", "m/masuk", { kode: $("#ik").value }).then(function (d) { kode = d.kelas.kode; pilihMasuk(d); });
    });
  }
  function layarNomor(kelas) {
    akar.innerHTML = RK.ruang("murid", esc(kelas.nama), "Berapa nomor absenmu?",
      '<form class="k-tumpuk k-isian"><div><label for="nm">Nomor absen</label><input class="k-besar" id="nm" inputmode="numeric" maxlength="2" autocomplete="off" required></div>' +
      '<div><label for="pn">PIN 4 angka</label><input class="k-besar" id="pn" inputmode="numeric" maxlength="4" autocomplete="off" required></div>' +
      '<p class="kecil">Baru pertama masuk? Buat PIN sendiri dan ingat baik-baik. Jangan pakai tanggal lahir.</p>' +
      '<p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Masuk</button><button type="button" class="tombol tombol-garis" id="kembali">Ganti kode</button></form>');
    $("#kembali").onclick = layarKode;
    kirimForm($("form", akar), function () {
      return masuk({ kode: kode, nomor: $("#nm").value.trim(), pin: $("#pn").value });
    });
  }
  function masuk(isi) {
    return RK.api("POST", "m/masuk", isi).then(function (d) {
      tukarProgres("umum", d.id);
      localStorage.setItem(KUNCI, JSON.stringify({ token: d.token, id: d.id, nomor: d.nomor, kelas: d.kelas.nama }));
      history.replaceState(null, "", location.pathname);
      return muat();
    });
  }

  /* ---------- mode kelompok ---------- */
  function pilihMasuk(d) { if (d.kelas.mode === "kelompok") layarKelompok(d); else layarNomor(d.kelas); }
  function layarKelompok(d) {
    if (!d.kelompok.length) {
      akar.innerHTML = '<div class="k-kosong"><h2>Kelompok belum dibagi</h2><p>Tunggu gurumu membagi kelompok, lalu coba lagi.</p><button type="button" class="tombol tombol-utama" id="ulang">Coba lagi</button></div>';
      $("#ulang").onclick = function () { RK.api("POST", "m/masuk", { kode: kode }).then(pilihMasuk, function (e) { RK.kabar(e.message); }); };
      return;
    }
    akar.innerHTML = '<div class="k-papan"><h1>' + esc(d.kelas.nama) + "</h1><p>Pilih kelompokmu. Satu kelompok cukup memakai satu gawai.</p></div>" +
      '<form class="k-tumpuk" style="margin-top:16px"><fieldset class="k-soal k-kotak"><legend>Kelompok berapa?</legend>' + d.kelompok.map(function (k) { return '<label><input type="radio" name="kel" value="' + k.nomor + '"><span><b>Kelompok ' + k.nomor + '</b><br><span class="kecil">Absen ' + k.anggota.join(", ") + "</span></span></label>"; }).join("") + "</fieldset>" +
      '<div class="k-kotak k-tumpuk k-isian"><div><label for="pn">PIN kelompok, 4 angka</label><input class="k-besar" id="pn" inputmode="numeric" maxlength="4" autocomplete="off" required></div><p class="kecil">Baru pertama masuk? Sepakati PIN bersama, lalu catat di buku.</p><p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Masuk</button><button type="button" class="tombol tombol-garis" id="kembali">Ganti kode</button></div></form>';
    $("#kembali").onclick = layarKode;
    kirimForm($("form", akar), function () {
      var x = $('input[name="kel"]:checked');
      return x ? masuk({ kode: kode, kelompok: +x.value, pin: $("#pn").value }) : Promise.reject(new Error("Pilih kelompokmu dulu."));
    });
  }
  function layarHadir() {
    var k = D.kelompok, h = k.hadir || k.anggota;
    akar.innerHTML = '<div class="k-papan"><h1>Kelompok ' + k.nomor + "</h1><p>Siapa yang ikut hari ini?</p></div>" +
      '<form class="k-tumpuk" style="margin-top:16px"><fieldset class="k-soal k-kotak"><legend>Hilangkan centang teman yang tidak masuk.</legend><div class="k-hadir">' + k.anggota.map(function (n) { return '<label><input type="checkbox" value="' + n + '"' + (h.indexOf(n) >= 0 ? " checked" : "") + "><span>No. " + n + "</span></label>"; }).join("") + '</div></fieldset><p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Mulai belajar</button></form>';
    kirimForm($("form", akar), function () {
      return RK.api("POST", "m/hadir", { hadir: Array.from(akar.querySelectorAll("input:checked")).map(function (x) { return +x.value; }) }, sesi().token).then(muat);
    });
  }
  /* peran bergilir tiap misi, supaya semua anggota memegang gawai */
  function peran(misi) {
    var h = D.kelompok && D.kelompok.hadir; if (!h || h.length < 2) return null;
    var o = function (g) { return h[(misi - 1 + g) % h.length]; };
    return h.length === 2 ? [["Memegang gawai", o(0)], ["Membaca soal dan memeriksa jawaban", o(1)]] : [["Memegang gawai", o(0)], ["Membaca soal", o(1)], ["Memeriksa jawaban", o(2)]];
  }
  function tampilPeran(misi) {
    var p = peran(misi), el = $(".k-main"); if (!p || !el) return;
    var lama = $(".k-peran", el); if (lama) lama.remove();
    $("header span", el).textContent = "Misi " + misi + " · gawai: No. " + p[0][1];
    var x = document.createElement("div"); x.className = "k-peran"; x.setAttribute("role", "dialog"); x.setAttribute("aria-label", "Peran misi " + misi);
    x.innerHTML = "<div><h2>Misi " + misi + (misi === 1 ? ": bagi peran" : ": ganti peran") + "</h2>" + p.map(function (y) { return "<p><span>" + y[0] + "</span><b>No. " + y[1] + "</b></p>"; }).join("") + (D.kelompok.hadir.length > 3 ? "<small>Anggota lain ikut berdiskusi dan menghitung di buku.</small>" : "") + '<button type="button" class="tombol k-kuning">Siap</button></div>';
    el.appendChild(x); $("button", x).onclick = function () { x.remove(); }; $("button", x).focus();
  }
  addEventListener("message", function (e) {
    if (e.origin === location.origin && e.data && e.data.rkelas === "mulai" && D && D.kelompok) tampilPeran(e.data.misi);
  });

  /* ---------- jeda dari guru ---------- */
  function aturJeda(j) {
    var el = $(".k-jeda");
    if (!j) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement("div"); el.className = "k-jeda"; el.setAttribute("role", "alert");
    el.innerHTML = "<h2>Jeda dulu</h2><p>Letakkan gawai dan perhatikan gurumu. Permainan berlanjut otomatis.</p>";
    document.body.appendChild(el);
  }
  /* ---------- Balap Kelas: terbuka sendiri di atas layar apa pun begitu guru menyiapkannya ---------- */
  var gim = null, usai = "";
  function aturBalon(id) {
    var s = sesi(); if (!id || id === usai || !s || !D || gim || (D.kelompok && !D.kelompok.hadir)) return;
    var n = D.kelompok ? D.kelompok.nomor : D.nomor;
    gim = RBALON.murid({
      id: id, token: s.token, nomor: n, kelompok: !!D.kelompok, nama: (D.kelompok ? "Kelompok " : "Nomor ") + n,
      peran: function (no) { var p = peran(no); return p ? "Gawai dipegang No. " + p[0][1] + ", soal dibacakan No. " + p[1][1] + "." : ""; },
      tutup: function () { gim = null; usai = id; if (D && D.kelas.mode !== (D.kelompok ? "kelompok" : "sendiri")) masukUlang("Gimnya selesai.", D.kelas.mode); else if (!$(".k-main")) muat(); }
    });
  }
  /* gim memakai cara masuk yang berbeda: gawai kelompok diminta masuk sebagai murid, atau sebaliknya */
  function masukUlang(awal, mode) {
    var m = $(".k-main button"); if (m) m.click();
    kode = D.kelas.kode; lepas();
    RK.api("POST", "m/masuk", { kode: kode }).then(pilihMasuk, layarKode).then(function () { RK.kabar(awal + (mode === "kelompok" ? " Masuk dengan kelompokmu, ya." : " Masuk dengan nomor absenmu masing-masing, ya.")); });
  }
  function sambut(d) { if (d.pindah && !gim) masukUlang("Gurumu menyiapkan balapan.", d.pindah); else aturBalon(d.balon); }
  setInterval(function () {
    var s = sesi(); if (!s || !D || document.hidden) return;
    RK.api("GET", "m/jeda", undefined, s.token).then(function (d) { aturJeda(d.jeda); sambut(d); }, function () { /* coba lagi nanti */ });
  }, 20000);

  function muat() {
    var s = sesi();
    if (!s) { layarKode(); return Promise.resolve(); }
    return RK.api("GET", "m/saya", undefined, s.token).then(function (d) { D = d; aturJeda(d.kelas.jeda); if (d.kelompok && !d.kelompok.hadir) layarHadir(); else rumah(); sambut(d); }, function (e) {
      if (e.status === 401) { lepas(); layarKode(); RK.kabar("Silakan masuk lagi ke kelasmu."); return; }
      akar.innerHTML = '<div class="k-kosong"><h2>Belum tersambung</h2><p>' + esc(e.message) + '</p><button type="button" class="tombol tombol-utama" id="ulang">Coba lagi</button></div>';
      $("#ulang").onclick = muat;
    });
  }

  function skor(id, j) { var t = D.tes.find(function (x) { return x.karya === id && x.jenis === j; }); return t ? t.skor : null; }
  function kartu(t) {
    var k = K[t.karya]; if (!k) return "";
    var beres = {}; D.hasil.forEach(function (h) { if (h.karya === k.id && h.selesai) beres[h.misi] = 1; });
    var n = Object.keys(beres).length, awal = skor(k.id, "awal"), akhir = skor(k.id, "akhir"), aksi, info = n + " dari " + k.misi.length + " bagian tuntas";
    if (t.tes && awal === null) { aksi = ["tes:awal", "Mulai dari tes awal"]; info = "5 soal singkat sebelum bermain. Kerjakan semampumu."; }
    else if (n < k.misi.length) aksi = ["main", n ? "Lanjutkan" : "Mainkan"];
    else if (t.tes && akhir === null) { aksi = ["tes:akhir", "Kerjakan tes akhir"]; info = "Semua misi tuntas. Tinggal 5 soal lagi."; }
    else { aksi = ["main", "Main lagi"]; if (t.tes) info = "Selesai. Tes awal " + awal + ", tes akhir " + akhir + "."; }
    return '<article class="k-kartu"><img src="/' + esc(k.sampul) + '" alt="" loading="lazy"><div><div><p class="alis">' + esc(k.topik) + "</p><h3>" + esc(k.judul) + "</h3></div>" +
      '<div class="k-maju" aria-hidden="true">' + k.misi.map(function (_, i) { return '<i class="' + (beres[i + 1] ? "k-ya" : "") + '"></i>'; }).join("") + "</div>" +
      '<p class="kecil">' + info + '</p>' + (k.manual && !n && D.hasil.some(function (h) { return h.karya === k.id; }) ? '<button type="button" class="tombol k-kuning" data-aksi="beres" data-id="' + k.id + '">Sudah selesai</button>' : "") + '<button type="button" class="tombol tombol-utama" data-aksi="' + aksi[0] + '" data-id="' + k.id + '">' + aksi[1] + "</button></div></article>";
  }
  function rumah() {
    akar.innerHTML = '<div class="k-tumpuk"><div class="k-papan"><h1>Halo, ' + (D.kelompok ? "Kelompok " + D.kelompok.nomor : "nomor " + D.nomor) + "</h1><p>" + esc(D.kelas.nama) + "</p>" + (D.kelompok ? '<div class="k-baris" style="justify-content:space-between"><p>Ikut hari ini: absen ' + D.kelompok.hadir.join(", ") + '</p><button type="button" class="tombol tombol-garis" id="ubah-hadir">Ubah</button></div>' : "") + "</div>" +
      (D.pesan ? '<div class="k-saran"><p><b>Pesan guru:</b> ' + esc(D.pesan) + '</p><button type="button" class="tombol tombol-garis" id="oke">Baik, sudah kubaca</button></div>' : "") +
      (D.tugas.map(kartu).join("") || '<div class="k-kosong"><h2>Belum ada tugas</h2><p>Gurumu belum memilih gim untuk kelas ini.</p><button type="button" class="tombol tombol-garis" id="segar">Periksa lagi</button></div>') +
      '<button type="button" class="tombol tombol-garis" id="keluar">Keluar dari kelas</button></div>';
    if ($("#oke")) $("#oke").onclick = function () { RK.api("POST", "m/pesan", {}, sesi().token).then(muat, function (e) { RK.kabar(e.message); }); };
    if ($("#ubah-hadir")) $("#ubah-hadir").onclick = layarHadir;
    if ($("#segar")) $("#segar").onclick = muat;
    $("#keluar").onclick = function () {
      RK.yakin("Keluar dari kelas?", "Hasilmu tetap tersimpan. Kamu bisa masuk lagi dengan " + (D.kelompok ? "kelompok" : "nomor absen") + " dan PIN yang sama.", "Keluar", function () {
        return RK.api("POST", "m/keluar", {}, sesi().token).catch(function () { /* tetap keluar di perangkat ini */ }).then(function () { lepas(); kode = ""; layarKode(); });
      });
    };
  }

  /* ---------- karya yang hasilnya dibaca dari progresnya sendiri (kelas-baca.js) ---------- */
  function bacaKarya(id) {
    var f = RBACA[id], isi; if (!f) return [];
    try { isi = JSON.parse(localStorage.getItem(K[id].kunci[0]) || "null"); return isi && typeof isi === "object" ? f(isi).slice(0, K[id].misi.length) : []; } catch (e) { return []; }
  }
  function kirimBacaan(id) {
    var s = sesi(); if (!s || !RBACA[id]) return;
    var kunci = KUNCI + ":terkirim:" + s.id + ":" + id, lama, baru = false;
    try { lama = JSON.parse(localStorage.getItem(kunci) || "[]"); } catch (e) { lama = []; }
    bacaKarya(id).forEach(function (x, i) {
      if (!x || (lama[i] && !x.selesai)) return;
      var isi = { misi: i + 1 };
      if (x.selesai) { isi.selesai = true; ["keliru", "bintang"].forEach(function (n) { if (isFinite(x[n]) && x[n] !== null) isi[n] = Math.round(x[n]); }); isi.dibantu = !!x.dibantu; }
      var tanda = JSON.stringify(isi); if (lama[i] === tanda) return;
      var pertama = x.selesai && !(lama[i] && JSON.parse(lama[i]).selesai);
      lama[i] = tanda; baru = true; RKELAS.antre(isi, id);
      if (pertama && $(".k-main") && i + 1 < K[id].misi.length) tampilPeran(i + 2);
    });
    if (baru) localStorage.setItem(kunci, JSON.stringify(lama));
  }

  function main(id) {
    var k = K[id], el = document.createElement("div"), pantau;
    el.className = "k-main";
    el.innerHTML = '<header><button type="button">← Kembali ke tugas</button><span>' + esc(k.judul) + '</span></header><iframe src="/' + esc(k.url) + '" title="' + esc(k.judul) + '" allow="fullscreen; autoplay"></iframe>';
    document.body.appendChild(el); document.documentElement.style.overflow = "hidden";
    history.pushState({ main: 1 }, "");
    $("button", el).onclick = function () { history.back(); };
    if (RBACA[id]) {
      pantau = setInterval(function () { kirimBacaan(id); }, 4000);
      var belum = bacaKarya(id).findIndex(function (x) { return !x || !x.selesai; });
      tampilPeran(belum < 0 ? 1 : belum + 1);
    } else if (k.manual) { RKELAS.antre({ misi: 1 }, id); tampilPeran(1); }
    addEventListener("popstate", function () {
      clearInterval(pantau); el.remove(); document.documentElement.style.overflow = "";
      /* karya menyimpan sekali lagi saat bingkainya ditutup */
      setTimeout(function () { kirimBacaan(id); setTimeout(muat, 900); }, 150);
    }, { once: true });
  }

  function tes(id, jenis) {
    RK.api("GET", "m/tes?karya=" + id + "&jenis=" + jenis, undefined, sesi().token).then(function (d) {
      akar.innerHTML = '<div class="k-tumpuk"><div class="k-papan"><h1>Tes ' + jenis + "</h1><p>" + esc(K[id].topik) + " · " + d.soal.length + " soal</p></div>" +
        '<p class="kecil">' + (jenis === "awal" ? "Tidak apa-apa kalau belum bisa. Tes ini membantu gurumu tahu apa yang perlu dibahas." : (D.kelompok ? "Diskusikan bersama, lalu jawab. Hasilnya dibandingkan dengan tes awal kelompokmu." : "Kerjakan sendiri, ya. Hasilnya dibandingkan dengan tes awalmu.")) + "</p>" +
        '<form class="k-tumpuk">' + d.soal.map(function (q, i) {
          return '<fieldset class="k-soal k-kotak"><legend>' + (i + 1) + ". " + esc(q.t) + "</legend>" + q.o.map(function (o, j) { return '<label><input type="radio" name="s' + i + '" value="' + j + '"><span>' + "ABCD"[j] + ". " + esc(o) + "</span></label>"; }).join("") + "</fieldset>";
        }).join("") + '<p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Kumpulkan jawaban</button><button type="button" class="tombol tombol-garis" id="batal">Nanti saja</button></form></div>';
      scrollTo(0, 0);
      $("#batal").onclick = rumah;
      kirimForm($("form", akar), function () {
        var j = d.soal.map(function (_, i) { var x = $('input[name="s' + i + '"]:checked'); return x ? +x.value : -1; });
        var kosong = j.map(function (x, i) { return x < 0 ? i + 1 : 0; }).filter(Boolean);
        if (kosong.length) return Promise.reject(new Error("Nomor " + kosong.join(", ") + " belum dijawab."));
        return RK.api("POST", "m/tes", { karya: id, jenis: jenis, jawaban: j }, sesi().token).then(function (h) {
          return muat().then(function () {
            scrollTo(0, 0);
            RK.kabar(jenis === "awal" ? "Tes awal tersimpan. Sekarang mainkan gimnya." : "Tes akhir selesai. Skormu " + h.skor + ".");
          });
        });
      });
    }, function (e) { RK.kabar(e.message); if (e.status === 401 || e.status === 409) muat(); });
  }

  akar.addEventListener("click", function (e) {
    var b = e.target.closest("[data-aksi]"); if (!b) return;
    var a = b.dataset.aksi.split(":");
    if (a[0] === "beres") { b.disabled = true; RKELAS.antre({ misi: 1, selesai: true }, b.dataset.id); setTimeout(muat, 1200); }
    else if (a[0] === "main") main(b.dataset.id); else tes(b.dataset.id, a[1]);
  });

  RK.karya().then(function (d) {
    K = d;
    if (!sesi()) return dariAlamat();
    return muat();
  }).catch(function () { akar.innerHTML = '<div class="k-kosong"><h2>Halaman belum termuat</h2><p>Periksa sambungan internet, lalu muat ulang halaman ini.</p></div>'; });
})();
