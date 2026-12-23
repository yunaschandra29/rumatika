/*
  RUMATIKA — pelapor hasil Mode Kelas
  Dipasang di karya yang mendukung Mode Kelas:
    <script src="/assets/kelas-lapor.js" data-karya="id-karya"></script>
  lalu karya memanggil (selalu dengan penjaga window.RKELAS &&):
    RKELAS.mulai(misi)            misi dibuka (nomor mulai dari 1)
    RKELAS.salah(teks)            satu jawaban keliru; teksnya tampil di rincian guru
    RKELAS.lapor(misi, {keliru, bintang: 1..3, dibantu})   misi tuntas
  Halaman murid juga memuat berkas ini untuk mengirim hasil karya yang dibaca lewat kelas-baca.js.
  Tidak melakukan apa pun jika murid tidak sedang masuk ke sebuah kelas.
  Hasil yang gagal terkirim disimpan di perangkat dan dikirim lagi nanti.
*/
(function () {
  "use strict";
  var KARYA = document.currentScript && document.currentScript.dataset.karya;
  var SESI = "rumatika:kelas", ANTRE = "rumatika:kelas:antre";
  var catatan = [], jalan = false;

  function baca(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* penuh atau diblokir */ } }
  function bersih(t) {
    var d = new DOMParser().parseFromString(String(t || ""), "text/html");
    return (d.body.textContent || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
  }
  function kabar(t) {
    var el = document.createElement("div");
    el.setAttribute("role", "status");
    el.textContent = t;
    el.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99999;background:#0F1E45;color:#fff;font:600 14px/1.35 Lexend,system-ui,sans-serif;padding:10px 16px;border-radius:12px;max-width:90vw;pointer-events:none";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  function kirim() {
    var s = baca(SESI), a = baca(ANTRE) || [];
    if (jalan || !s || !s.token) return;
    var i = a.findIndex(function (x) { return x.murid === s.id; });
    if (i < 0) return;
    var x = a[i];
    jalan = true;
    fetch("/api/kelas/m/hasil", {
      method: "POST", keepalive: true,
      headers: { "content-type": "application/json", authorization: "Bearer " + s.token },
      body: JSON.stringify(x.isi)
    }).then(function (r) {
      if (r.status === 401 || r.status >= 500) throw new Error("nanti");
      return r.json();
    }).then(function (d) {
      var b = baca(ANTRE) || [];
      tulis(ANTRE, b.filter(function (y) { return y.no !== x.no; }));
      jalan = false;
      if (d.ok && x.isi.selesai) kabar("Hasil misi " + x.isi.misi + " terkirim ke gurumu.");
      kirim();
    }).catch(function () {
      jalan = false;
      if (x.isi.selesai && !x.kabari) {
        x.kabari = 1;
        var b = baca(ANTRE) || [];
        b.forEach(function (y) { if (y.no === x.no) y.kabari = 1; });
        tulis(ANTRE, b);
        kabar("Hasil tersimpan di perangkat ini dan akan dikirim saat tersambung.");
      }
    });
  }
  function antre(isi, karya) {
    var s = baca(SESI);
    karya = karya || KARYA;
    if (!s || !s.token || !karya) return;
    var a = baca(ANTRE) || [];
    isi.karya = karya;
    a.push({ no: Date.now() + "-" + Math.random().toString(36).slice(2), murid: s.id, isi: isi });
    tulis(ANTRE, a.slice(-60));
    kirim();
  }

  /* halaman murid memakai kabar ini untuk menggilir peran anggota kelompok */
  function induk(jenis, misi) { try { if (parent !== window) parent.postMessage({ rkelas: jenis, misi: misi }, location.origin); } catch (e) { /* dibuka langsung */ } }

  window.RKELAS = {
    kirim: kirim,
    antre: antre,
    mulai: function (misi) { catatan = []; antre({ misi: misi }); induk("mulai", misi); },
    salah: function (t) { t = bersih(t); if (t && catatan.length < 6 && catatan.indexOf(t) < 0) catatan.push(t); },
    lapor: function (misi, h) {
      antre({ misi: misi, selesai: true, keliru: Math.max(0, h.keliru | 0), bintang: Math.min(3, Math.max(1, h.bintang | 0)), dibantu: !!h.dibantu, catatan: catatan });
      catatan = [];
    }
  };
  addEventListener("online", kirim);
  setInterval(kirim, 20000);
  setTimeout(kirim, 1500);
})();
