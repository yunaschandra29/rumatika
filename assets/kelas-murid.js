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
  function lepas() { var s = sesi(); if (s) tukarProgres(s.id, "umum"); localStorage.removeItem(KUNCI); D = null; }

  function kirimForm(f, kerja) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var g = $(".k-galat", f), b = $("button[type=submit]", f);
      g.hidden = true; b.disabled = true;
      kerja().catch(function (x) { g.textContent = x.message; g.hidden = false; }).then(function () { b.disabled = false; });
    };
  }

  function layarKode() {
    akar.innerHTML = '<div class="k-papan"><h1>Masuk kelas</h1><p>Tulis kode dari gurumu.</p></div>' +
      '<form class="k-kotak k-tumpuk k-isian" style="margin-top:16px"><div><label for="ik">Kode kelas</label><input class="k-besar" id="ik" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="TENDA-123" required></div>' +
      '<p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Lanjut</button></form>' +
      '<p class="kecil" style="margin-top:18px">Bapak/Ibu guru? <a href="/kelas/guru/">Masuk ke halaman guru</a></p>';
    $("#ik").value = kode;
    kirimForm($("form", akar), function () {
      return RK.api("POST", "m/masuk", { kode: $("#ik").value }).then(function (d) { kode = d.kelas.kode; layarNomor(d.kelas); });
    });
  }
  function layarNomor(kelas) {
    akar.innerHTML = '<div class="k-papan"><h1>' + esc(kelas.nama) + "</h1><p>Berapa nomor absenmu?</p></div>" +
      '<form class="k-kotak k-tumpuk k-isian" style="margin-top:16px"><div><label for="nm">Nomor absen</label><input class="k-besar" id="nm" inputmode="numeric" maxlength="2" autocomplete="off" required></div>' +
      '<div><label for="pn">PIN 4 angka</label><input class="k-besar" id="pn" inputmode="numeric" maxlength="4" autocomplete="off" required></div>' +
      '<p class="kecil">Baru pertama masuk? Buat PIN sendiri dan ingat baik-baik. Jangan pakai tanggal lahir.</p>' +
      '<p class="k-galat" role="alert" hidden></p><button type="submit" class="tombol tombol-utama">Masuk</button><button type="button" class="tombol tombol-garis" id="kembali">Ganti kode</button></form>';
    $("#kembali").onclick = layarKode;
    kirimForm($("form", akar), function () {
      return RK.api("POST", "m/masuk", { kode: kode, nomor: $("#nm").value.trim(), pin: $("#pn").value }).then(function (d) {
        tukarProgres("umum", d.id);
        localStorage.setItem(KUNCI, JSON.stringify({ token: d.token, id: d.id, nomor: d.nomor, kelas: d.kelas.nama }));
        history.replaceState(null, "", location.pathname);
        return muat();
      });
    });
  }

  function muat() {
    var s = sesi();
    if (!s) { layarKode(); return Promise.resolve(); }
    return RK.api("GET", "m/saya", undefined, s.token).then(function (d) { D = d; rumah(); }, function (e) {
      if (e.status === 401) { lepas(); layarKode(); RK.kabar("Silakan masuk lagi ke kelasmu."); return; }
      akar.innerHTML = '<div class="k-kosong"><h2>Belum tersambung</h2><p>' + esc(e.message) + '</p><button type="button" class="tombol tombol-utama" id="ulang">Coba lagi</button></div>';
      $("#ulang").onclick = muat;
    });
  }

  function skor(id, j) { var t = D.tes.find(function (x) { return x.karya === id && x.jenis === j; }); return t ? t.skor : null; }
  function kartu(t) {
    var k = K[t.karya]; if (!k) return "";
    var beres = {}; D.hasil.forEach(function (h) { if (h.karya === k.id && h.selesai) beres[h.misi] = 1; });
    var n = Object.keys(beres).length, awal = skor(k.id, "awal"), akhir = skor(k.id, "akhir"), aksi, info = n + " dari " + k.misi.length + " misi tuntas";
    if (t.tes && awal === null) { aksi = ["tes:awal", "Mulai dari tes awal"]; info = "5 soal singkat sebelum bermain. Kerjakan semampumu."; }
    else if (n < k.misi.length) aksi = ["main", n ? "Lanjutkan misi" : "Mainkan"];
    else if (t.tes && akhir === null) { aksi = ["tes:akhir", "Kerjakan tes akhir"]; info = "Semua misi tuntas. Tinggal 5 soal lagi."; }
    else { aksi = ["main", "Main lagi"]; if (t.tes) info = "Selesai. Tes awal " + awal + ", tes akhir " + akhir + "."; }
    return '<article class="k-kartu"><img src="/' + esc(k.sampul) + '" alt="" loading="lazy"><div><div><p class="alis">' + esc(k.topik) + "</p><h3>" + esc(k.judul) + "</h3></div>" +
      '<div class="k-maju" aria-hidden="true">' + k.misi.map(function (_, i) { return '<i class="' + (beres[i + 1] ? "k-ya" : "") + '"></i>'; }).join("") + "</div>" +
      '<p class="kecil">' + info + '</p><button type="button" class="tombol tombol-utama" data-aksi="' + aksi[0] + '" data-id="' + k.id + '">' + aksi[1] + "</button></div></article>";
  }
  function rumah() {
    akar.innerHTML = '<div class="k-tumpuk"><div class="k-papan"><h1>Halo, nomor ' + D.nomor + "</h1><p>" + esc(D.kelas.nama) + "</p></div>" +
      (D.pesan ? '<div class="k-saran"><p><b>Pesan guru:</b> ' + esc(D.pesan) + '</p><button type="button" class="tombol tombol-garis" id="oke">Baik, sudah kubaca</button></div>' : "") +
      (D.tugas.map(kartu).join("") || '<div class="k-kosong"><h2>Belum ada tugas</h2><p>Gurumu belum memilih gim untuk kelas ini.</p><button type="button" class="tombol tombol-garis" id="segar">Periksa lagi</button></div>') +
      '<button type="button" class="tombol tombol-garis" id="keluar">Keluar dari kelas</button></div>';
    if ($("#oke")) $("#oke").onclick = function () { RK.api("POST", "m/pesan", {}, sesi().token).then(muat, function (e) { RK.kabar(e.message); }); };
    if ($("#segar")) $("#segar").onclick = muat;
    $("#keluar").onclick = function () {
      RK.yakin("Keluar dari kelas?", "Hasilmu tetap tersimpan. Kamu bisa masuk lagi dengan nomor absen dan PIN yang sama.", "Keluar", function () {
        return RK.api("POST", "m/keluar", {}, sesi().token).catch(function () { /* tetap keluar di perangkat ini */ }).then(function () { lepas(); kode = ""; layarKode(); });
      });
    };
  }

  function main(id) {
    var k = K[id], el = document.createElement("div");
    el.className = "k-main";
    el.innerHTML = '<header><button type="button">← Kembali ke tugas</button><span>' + esc(k.judul) + '</span></header><iframe src="/' + esc(k.url) + '" title="' + esc(k.judul) + '" allow="fullscreen; autoplay"></iframe>';
    document.body.appendChild(el); document.documentElement.style.overflow = "hidden";
    history.pushState({ main: 1 }, "");
    $("button", el).onclick = function () { history.back(); };
    addEventListener("popstate", function () { el.remove(); document.documentElement.style.overflow = ""; setTimeout(muat, 700); }, { once: true });
  }

  function tes(id, jenis) {
    RK.api("GET", "m/tes?karya=" + id + "&jenis=" + jenis, undefined, sesi().token).then(function (d) {
      akar.innerHTML = '<div class="k-tumpuk"><div class="k-papan"><h1>Tes ' + jenis + "</h1><p>" + esc(K[id].topik) + " · " + d.soal.length + " soal</p></div>" +
        '<p class="kecil">' + (jenis === "awal" ? "Tidak apa-apa kalau belum bisa. Tes ini membantu gurumu tahu apa yang perlu dibahas." : "Kerjakan sendiri, ya. Hasilnya dibandingkan dengan tes awalmu.") + "</p>" +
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
    if (a[0] === "main") main(b.dataset.id); else tes(b.dataset.id, a[1]);
  });

  RK.karya().then(function (d) {
    K = d;
    var m = /^#([A-Za-z]+-\d{3})$/.exec(location.hash);
    if (m) kode = m[1].toUpperCase();
    if (m && !sesi()) return RK.api("POST", "m/masuk", { kode: kode }).then(function (x) { layarNomor(x.kelas); }, layarKode);
    return muat();
  }).catch(function () { akar.innerHTML = '<div class="k-kosong"><h2>Halaman belum termuat</h2><p>Periksa sambungan internet, lalu muat ulang halaman ini.</p></div>'; });
})();
