/* RUMATIKA — membuat berkas Excel (.xlsx) hasil kelas di perangkat guru, tanpa mengirim data ke mana pun.
   REXCEL.unduh(namaBerkas, lembar) · lembar = [{ nama, lebar: [angka], beku: jumlah baris kepala, baris: [[sel]] }]
   sel = teks | angka | null | { v: nilai, g: "judul" | "kepala" | "persen" | "desimal" | "redup" } */
var REXCEL = (function () {
  "use strict";
  var GAYA = { judul: 1, kepala: 2, persen: 3, desimal: 4, redup: 5 };
  var enc = new TextEncoder(), T = [];
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function kolom(i) { var s = ""; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  function sel(v, b, i) {
    var g = 0, a = kolom(i) + b;
    if (v && typeof v === "object") { g = GAYA[v.g] || 0; v = v.v; }
    var s = g ? ' s="' + g + '"' : "";
    if (v === null || v === undefined || v === "") return g ? "<c r=\"" + a + '"' + s + "/>" : "";
    if (typeof v === "number") return '<c r="' + a + '"' + s + "><v>" + v + "</v></c>";
    /* teks selalu ditulis sebagai teks, tidak pernah sebagai rumus */
    return '<c r="' + a + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + x(v) + "</t></is></c>";
  }
  var KEPALA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  function lembarXml(L) {
    var beku = L.beku || 0;
    return KEPALA + '<worksheet xmlns="' + NS + '"><sheetViews><sheetView workbookViewId="0">' + (beku ? '<pane ySplit="' + beku + '" topLeftCell="A' + (beku + 1) + '" activePane="bottomLeft" state="frozen"/>' : "") + "</sheetView></sheetViews>" +
      "<cols>" + L.lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" +
      L.baris.map(function (r, j) { return '<row r="' + (j + 1) + '">' + r.map(function (v, i) { return sel(v, j + 1, i); }).join("") + "</row>"; }).join("") + "</sheetData></worksheet>";
  }
  var STYLES = KEPALA + '<styleSheet xmlns="' + NS + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.00"/></numFmts>' +
    '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF14295E"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF5A6785"/><name val="Calibri"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2554D6"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function berkas(L) {
    var P = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    var B = [
      ["[Content_Types].xml", KEPALA + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + P + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + P + 'styles+xml"/>' + L.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + P + 'worksheet+xml"/>'; }).join("") + "</Types>"],
      ["_rels/.rels", KEPALA + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", KEPALA + '<workbook xmlns="' + NS + '" xmlns:r="' + R + '"><sheets>' + L.map(function (s, i) { return '<sheet name="' + x(s.nama) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>"],
      ["xl/_rels/workbook.xml.rels", KEPALA + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + L.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") + '<Relationship Id="rId' + (L.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", STYLES]
    ];
    L.forEach(function (s, i) { B.push(["xl/worksheets/sheet" + (i + 1) + ".xml", lembarXml(s)]); });
    return B;
  }
  /* zip tanpa kompresi */
  function zip(B) {
    var isi = [], pusat = [], letak = 0, d = new Date(), jam = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, tgl = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(), besar = 0;
    function kpl(tanda, panjang, tulis) { var v = new DataView(new ArrayBuffer(panjang)); v.setUint32(0, tanda, true); tulis(v); return new Uint8Array(v.buffer); }
    B.forEach(function (f) {
      var nama = enc.encode(f[0]), data = enc.encode(f[1]), c = crc(data), di = letak;
      function umum(v, o) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 6, jam, true); v.setUint16(o + 8, tgl, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, nama.length, true); }
      isi.push(kpl(0x04034B50, 30, function (v) { umum(v, 4); }), nama, data); letak += 30 + nama.length + data.length;
      pusat.push(kpl(0x02014B50, 46, function (v) { v.setUint16(4, 20, true); umum(v, 6); v.setUint32(42, di, true); }), nama); besar += 46 + nama.length;
    });
    return new Blob(isi.concat(pusat, [kpl(0x06054B50, 22, function (v) { v.setUint16(8, B.length, true); v.setUint16(10, B.length, true); v.setUint32(12, besar, true); v.setUint32(16, letak, true); })]), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function unduh(nama, L) {
    var a = document.createElement("a"), u = URL.createObjectURL(zip(berkas(L)));
    a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }
  return { unduh: unduh };
})();
