/* Logo Rumatika di dalam karya: hanya di halaman muka dan halaman pengembang, tidak saat bermain
   (keputusan pemilik, 24 Desember 2026).
   Pakai di <head> karya: <script src="/assets/logo-karya.js" data-kiri="3" data-bawah="4" data-tema="alas" defer></script>
   data-kiri / data-kanan dan data-bawah / data-atas = jarak dari tepi panggung dalam persen.
   data-tema: alas (alas putih), gelap (tulisan putih), terang (tulisan biru tua).
   data-pilih (opsional) = selektor tombol utama bila tombolnya tanpa teks.
   data-mulai (opsional) = pola teks tombol utama di halaman muka. */
(function () {
  var me = document.currentScript, d = me.dataset, muka = null, calon = null, logo = null;
  var pola = new RegExp(d.mulai || '^\\W*(mulai|masuk|buka|naik|berangkat|nyalakan|ketuk untuk|main dengan|lanjut)', 'i');
  var M = '/assets/merek/logo-rumatika';
  function lihat(e) { return e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : !!e.offsetParent; }
  function teratas(e) {
    var r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!t && (e.contains(t) || t.contains(e));
  }
  function panggung(e) {
    var b = null;
    for (; e && e !== document.body; e = e.parentElement) {
      var r = e.getBoundingClientRect(), q = r.width / r.height;
      if (r.width > innerWidth * .45 && (r.height > innerHeight * .5 || innerHeight > innerWidth) && q > 1.6 && q < 1.95) b = r;
    }
    return b || innerHeight > innerWidth && { kosong: 1, left: 0, top: 0, width: innerWidth, height: innerHeight } || { left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight };
  }
  function tanda(e) {
    var p = panggung(e), r = e.getBoundingClientRect();
    return { teks: (e.innerText || e.value || '').trim(), kelas: e.className, x: (r.left + r.width / 2 - p.left) / p.width, y: (r.top + r.height / 2 - p.top) / p.height, p: p };
  }
  function sama(a, b) { return a.teks === b.teks && a.kelas === b.kelas && Math.abs(a.x - b.x) < .03 && Math.abs(a.y - b.y) < .03; }
  function tombolMuka() {
    var l = document.querySelectorAll(d.pilih || 'button,a,[role=button]'), i, t;
    for (i = 0; i < l.length; i++) {
      if (!d.pilih && !pola.test(l[i].innerText || '')) continue;
      if (!lihat(l[i]) || !teratas(l[i])) continue;
      t = tanda(l[i]); t.b = l[i].getBoundingClientRect();
      if (t.p.kosong) continue; /* layar tegak tanpa panggung 16:9: logo tidak ditampilkan */
      if (muka) { if (sama(muka, t)) return t; continue; }
      if (calon && sama(calon, t)) { muka = t; return t; }
      calon = t; return null;
    }
    return null;
  }
  var siap = false, pra = new Image(); pra.onload = function () { siap = true; }; pra.src = M + (d.tema === 'gelap' ? '-gelap' : '') + '.webp';
  function gambar(t) {
    if (!t || !siap) { if (logo) logo.style.display = 'none'; return; }
    if (!logo) {
      logo = document.createElement('div'); logo.id = 'logo-karya';
      logo.setAttribute('role', 'img'); logo.setAttribute('aria-label', 'Rumatika');
    }
    var w = document.fullscreenElement || document.body, p = t.p, l = p.width * .12, a = d.tema !== 'gelap' && d.tema !== 'terang';
    if (logo.parentNode !== w) w.appendChild(logo);
    var pad = a ? l * .06 : 0, W = l + pad * 2, H = l * .325 + pad * 2;
    var x = d.kanan ? p.left + p.width * (1 - d.kanan / 100) - W : p.left + p.width * (d.kiri || 3) / 100;
    var y = d.atas ? p.top + p.height * d.atas / 100 : p.top + p.height * (1 - (d.bawah || 4) / 100) - H;
    if (x < t.b.right && x + W > t.b.left && y < t.b.bottom && y + H > t.b.top) { logo.style.display = 'none'; return; }
    logo.style.cssText = 'display:block;position:fixed;pointer-events:none;z-index:2147483000;margin:0;box-sizing:border-box;left:' + x + 'px;top:' + y + 'px;width:' + W + 'px;height:' + H + 'px;border-radius:' + l * .08 + 'px;background:' +
      (a ? 'rgba(255,255,255,.92) ' : '') + 'url(' + M + (d.tema === 'gelap' ? '-gelap' : '') + '.webp) center/' + l + 'px auto no-repeat';
  }
  function cerah(e) {
    var c = (getComputedStyle(e).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    return c[0] * .3 + c[1] * .59 + c[2] * .11 > 140;
  }
  var X = "//body//*[not(self::script or self::style or self::button or self::title)]/text()[contains(.,'Yunas Chandra')]", lewat = new WeakSet();
  function cari() { return document.evaluate(X, document, null, 7, null); }
  function kreditMuka() { for (var h = cari(), i = 0; i < h.snapshotLength; i++) if (lihat(h.snapshotItem(i).parentElement) && !h.snapshotItem(i).parentElement.closest('[data-logo-karya-ada]')) lewat.add(h.snapshotItem(i).parentElement); }
  function pengembang() {
    document.querySelectorAll('[data-logo-karya-isi]').forEach(function (g) {
      var u = 'url("' + M + (cerah(g.nama || g.parentElement) ? '-gelap' : '') + '.webp")';
      if (g.style.backgroundImage !== u) g.style.backgroundImage = u;
    });
    var h = cari(), i, e, b, n;
    for (i = 0; i < h.snapshotLength; i++) {
      e = h.snapshotItem(i).parentElement;
      if (lewat.has(e) || e.closest('button,svg') || !lihat(e)) continue;
      for (n = e, b = 0; n && b < 4 && !/surel|email|@|unit/i.test(n.textContent); b++) n = n.parentElement;
      if (!n || b > 3) continue;
      b = e.closest('dd,td,h1,h2,h3,h4,p,div'); if (!b) continue;
      if (b !== e && /flex|grid/.test(getComputedStyle(b).display)) { b = e; while (b.parentElement && !/flex|grid/.test(getComputedStyle(b.parentElement).display)) b = b.parentElement; }
      if ((b.parentElement && b.parentElement.querySelector('[data-logo-karya-isi]'))) continue;
      var r = b.getBoundingClientRect(), s = b.offsetWidth ? r.width / b.offsetWidth : 1, p = panggung(b), l = Math.min(p.width * .15 / s, b.clientWidth || 1e9);
      if (l < 40) continue;
      var terang = cerah(e);
      var g = document.createElement('span'); g.setAttribute('data-logo-karya-isi', ''); g.setAttribute('role', 'img'); g.setAttribute('aria-label', 'Rumatika');
      g.style.cssText = 'display:flow-root;width:' + l + 'px;height:' + l * .325 + 'px;margin:0 ' + (getComputedStyle(b).textAlign === 'center' ? 'auto ' : '0 ') + l * .05 + 'px;background:url(' + M + (terang ? '-gelap' : '') + '.webp) center/contain no-repeat';
      g.nama = e; b.setAttribute('data-logo-karya-ada', ''); b.insertBefore(g, b.firstChild);
      if (!/rumatika\.id/i.test(n.textContent)) {
        var k = document.createElement('span');
        k.style.cssText = 'display:block;font-size:' + Math.max(p.width * .0125 / s, 9) + 'px;font-weight:400;line-height:1.5;letter-spacing:normal;text-transform:none';
        k.innerHTML = (/founder rumatika/i.test(n.textContent) ? '' : 'Founder Rumatika · ') + '<a href="https://rumatika.id" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">rumatika.id</a>';
        var z = e, u; while (z.parentElement !== b && z !== b) z = z.parentElement;
        if (!/Perdana/.test(h.snapshotItem(i).data)) b.appendChild(k);
        else if (z === b) b.insertBefore(k, h.snapshotItem(i).nextSibling); else b.insertBefore(k, z.nextSibling);
        u = k.nextSibling; if (u && u.nodeType === 3 && !u.data.trim()) u = u.nextSibling;
        if (u && u.nodeName === 'BR') u.style.display = 'none';
      }
    }
  }
  function cek() { try { var t = tombolMuka(); gambar(t); if (t) kreditMuka(); else if (muka) pengembang(); } catch (e) {} }
  function mulai() { cek(); setInterval(cek, 300); addEventListener('resize', cek); document.addEventListener('click', function () { setTimeout(cek, 30); }, true); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mulai); else mulai();
})();
