/* Formulir pengantar WhatsApp: pengirim mengisi nama dan asal sebelum chat dibuka.
   Berlaku untuk semua tautan wa.me/<nomor>; tautan berbagi (wa.me/?text=) dan halaman
   Kontak (punya formulir sendiri) tidak ikut. Isian tidak dikirim ke server Rumatika,
   hanya diingat di tab ini (sessionStorage). Tanpa JavaScript, tautan tetap jalan. */
(function () {
  "use strict";
  var KUNCI = "rumatika:pengirim-wa", jendela, tujuan = "", sapaan = "Halo Pak Yunas";

  function rapikan(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  /* Bentuk baku pesan. Dipakai juga oleh halaman Kontak di assets/site.js. */
  function susun(salam, nama, asal, isi) {
    return salam + ",\n\nNama: " + rapikan(nama) + "\nAsal: " + rapikan(asal) + "\n\n" + isi;
  }

  function buat() {
    jendela = document.createElement("dialog");
    jendela.className = "jendela-segera jendela-wa";
    jendela.setAttribute("aria-labelledby", "wa-judul");
    jendela.innerHTML =
      '<form novalidate><h2 id="wa-judul">Kenalan dulu, ya</h2>' +
      "<p>Nama dan asal Anda akan tertulis di awal pesan WhatsApp.</p>" +
      '<label class="isian" for="wa-nama"><span>Nama</span><input id="wa-nama" type="text" autocomplete="name" maxlength="60" placeholder="Contoh: Bu Rina" aria-describedby="wa-galat"></label>' +
      '<label class="isian" for="wa-asal"><span>Asal sekolah atau kota</span><input id="wa-asal" type="text" autocomplete="organization" maxlength="80" placeholder="Contoh: SMPN 2 Cikarang" aria-describedby="wa-galat"></label>' +
      '<p class="wa-galat" id="wa-galat" role="alert"></p>' +
      '<div class="jendela-aksi"><button class="tombol tombol-wa" type="submit">Lanjut ke WhatsApp</button>' +
      '<button class="tombol tombol-garis" type="button" data-batal>Batal</button></div></form>';
    document.body.appendChild(jendela);
    jendela.querySelector("[data-batal]").addEventListener("click", function () { jendela.close(); });
    jendela.addEventListener("click", function (e) { if (e.target === jendela) jendela.close(); });
    jendela.addEventListener("input", function (e) {
      e.target.removeAttribute("aria-invalid");
      jendela.querySelector("#wa-galat").textContent = "";
    });
    jendela.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var n = jendela.querySelector("#wa-nama"), a = jendela.querySelector("#wa-asal");
      if (!periksa(n, a, jendela.querySelector("#wa-galat"))) return;
      try { sessionStorage.setItem(KUNCI, JSON.stringify([rapikan(n.value), rapikan(a.value)])); } catch (err) { /* tidak apa-apa */ }
      var u = new URL(tujuan);
      var isi = u.searchParams.get("text") || "saya ingin bertanya: ";
      var salam = sapaan, m = /^((?:Halo|Assalamu'alaikum)[^,\n]*),\s*/.exec(isi);
      if (m) { salam = m[1]; isi = isi.slice(m[0].length); }
      isi = isi.charAt(0).toUpperCase() + isi.slice(1);
      var t = document.createElement("a");
      t.href = u.origin + u.pathname + "?text=" + encodeURIComponent(susun(salam, n.value, a.value, isi));
      t.target = "_blank"; t.rel = "noopener"; t.setAttribute("data-wa-siap", "");
      document.body.appendChild(t); t.click(); t.remove();
      jendela.close();
    });
  }

  /* Benar bila nama dan asal terisi; bila tidak, tampilkan pesan dan arahkan ke isian yang kosong. */
  function periksa(n, a, galat) {
    var kosong = [n, a].filter(function (x) {
      var k = !rapikan(x.value);
      if (k) x.setAttribute("aria-invalid", "true"); else x.removeAttribute("aria-invalid");
      return k;
    });
    galat.textContent = !kosong.length ? "" : kosong.length === 2 ? "Isi nama dan asal dulu." : kosong[0] === n ? "Isi nama dulu." : "Isi asal sekolah atau kota dulu.";
    if (kosong.length) kosong[0].focus();
    return !kosong.length;
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || a.id === "kirim-wa" || a.hasAttribute("data-wa-siap") || !/^https:\/\/wa\.me\/\d/.test(a.href)) return;
    if (typeof HTMLDialogElement !== "function") return;
    e.preventDefault();
    if (!jendela) buat();
    tujuan = a.href;
    var lama = null;
    try { lama = JSON.parse(sessionStorage.getItem(KUNCI)); } catch (err) { /* abaikan */ }
    var n = jendela.querySelector("#wa-nama"), s = jendela.querySelector("#wa-asal");
    if (lama) { n.value = n.value || lama[0]; s.value = s.value || lama[1]; }
    jendela.showModal();
    n.focus();
  });

  window.RWA = { susun: susun, periksa: periksa };
})();
