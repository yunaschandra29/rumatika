"""Halaman Toko Rumatika: rumatika.id/toko/ dan rumatika.id/toko/fase-<x>/.

Dipanggil oleh alat/artikel.py (jangan dijalankan sendiri). Sumber data: data/konten/toko.json,
bisa diisi dari /admin. Pembayaran dan pengiriman berkas ada di UTAS; tombol "Beli" membuka
tautan bayar UTAS. Tautan yang masih kosong memunculkan jendela "Segera hadir".

Hasil: toko/index.html, toko/fase-<x>/index.html, data/toko-produk.json (dibaca worker/toko.js), data/toko.js (dibaca portal untuk tombol
di Ruang Fase). Jangan diedit manual.
"""

import json
import shutil
from urllib.parse import quote

PRODUK = []  # nama semua produk bertombol; ditulis ke data/toko-produk.json untuk pencatat klik
KELAS_ROMAWI = {"VII": "7", "VIII": "8", "IX": "9"}


def rupiah(n):
    return "Rp" + f"{int(n):,}".replace(",", ".")


def baca(akar):
    berkas = akar / "data" / "konten" / "toko.json"
    if not berkas.exists():
        return {"harga": {}, "fase": []}
    return json.loads(berkas.read_text(encoding="utf-8"))


def id_bab(b):
    return f"bab-{b['kelas'].lower()}-{b['no']}"


def peta_karya(toko):
    """karya id -> daftar (fase, bab) yang memakainya; untuk kartu "Untuk Guru"."""
    peta = {}
    for f in toko["fase"]:
        for b in f.get("bab", []):
            for k in b.get("karya", []):
                peta.setdefault(k, []).append((f["kode"], b))
    return peta


def tombol_beli(A, nama, tautan, teks="Beli", kelas="tombol tombol-utama"):
    """Tombol ke halaman bayar UTAS. Tautan kosong -> jendela Segera hadir (diatur skrip di halaman)."""
    if nama not in PRODUK:
        PRODUK.append(nama)
    if tautan:
        return f'<a class="{kelas}" data-produk="{A.E(nama)}" href="{A.E(tautan)}" target="_blank" rel="noopener">{A.E(teks)}</a>'
    return f'<a class="{kelas}" data-produk="{A.E(nama)}" data-minat href="#segera" data-segera="{A.E(nama)}">{A.E(teks)}</a>'


def skrip_segera(A, kontak):
    wa = A.E(kontak.get("wa", ""))
    return f"""
<dialog class="jendela-segera" id="jendela-segera" aria-labelledby="segera-judul">
  <p class="alis">Segera hadir</p>
  <h2 id="segera-judul">Produk ini sedang disiapkan</h2>
  <p id="segera-teks">Tautan pembeliannya belum dibuka. Kabari kami lewat WhatsApp, nanti kami kirimkan begitu tersedia.</p>
  <div class="jendela-aksi">
    <a class="tombol tombol-wa" id="segera-wa" href="https://wa.me/{wa}" target="_blank" rel="noopener">Kabari saya lewat WhatsApp</a>
    <button class="tombol tombol-garis" type="button" id="segera-tutup">Tutup</button>
  </div>
</dialog>
<script>
(function () {{
  var d = document.getElementById("jendela-segera");
  if (!d) return;
  var wa = "https://wa.me/{wa}?text=";
  document.addEventListener("click", function (e) {{
    var a = e.target.closest && e.target.closest("[data-segera]");
    if (!a) return;
    e.preventDefault();
    var nama = a.getAttribute("data-segera");
    document.getElementById("segera-judul").textContent = nama + " segera hadir";
    document.getElementById("segera-wa").href = wa + encodeURIComponent(
      "Halo Pak Yunas, saya tertarik dengan " + nama + " di Toko Rumatika. Mohon kabari saya jika sudah tersedia.");
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }});
  document.getElementById("segera-tutup").addEventListener("click", function () {{ d.close ? d.close() : d.removeAttribute("open"); }});
  d.addEventListener("click", function (e) {{ if (e.target === d && d.close) d.close(); }});
}})();
</script>
"""


def kartu_paket(A, p, paket):
    sampul = "".join(f'<img src="{p}{A.E(s)}" alt="" loading="lazy" width="84" height="120">' for s in paket.get("sampul", []))
    isi = "".join(f"<li>{A.E(x)}</li>" for x in paket.get("isi", []))
    coret = (f'<p class="paket-coret"><s>{rupiah(paket["hargaCoret"])}</s> jika dibeli terpisah</p>'
             if paket.get("hargaCoret") else "")
    sorot = " paket-sorot" if paket.get("sorot") else ""
    pita = '<span class="paket-pita">Paling hemat</span>' if paket.get("sorot") else ""
    return (f'<article class="paket{sorot}">{pita}<div class="paket-sampul">{sampul}</div>'
            f'<h3>{A.E(paket["nama"])}</h3><p class="paket-harga">{rupiah(paket["harga"])}</p>{coret}'
            f'<ul>{isi}</ul>{tombol_beli(A, paket["nama"], paket.get("tautan", ""), "Beli paket")}</article>')


def data_produk(A, f, toko, kanonik):
    """Data terstruktur Product untuk Google."""
    h = toko["harga"]
    barang = []

    def tambah(nama, harga, url, gambar=None):
        o = {"@type": "Product", "name": nama, "brand": {"@type": "Brand", "name": "Rumatika"},
             "offers": {"@type": "Offer", "price": str(harga), "priceCurrency": "IDR",
                        "availability": "https://schema.org/InStock" if url else "https://schema.org/PreOrder",
                        "url": kanonik}}
        if gambar:
            o["image"] = f"{A.SITUS}/{gambar}"
        barang.append(o)

    for p in f.get("paket", []):
        tambah(p["nama"], p["harga"], p.get("tautan"), (p.get("sampul") or [None])[0])
    for b in f.get("bukuMurid", []):
        tambah(f"Buku Murid Matematika Kelas {b['kelas']}", h.get("bukuMurid", 0), b.get("tautan"), b.get("sampul"))
    for b in f.get("bukuGuru", []):
        tambah(f"MASTERCLASS MATEMATIKA: {b['elemen']}", h.get("bukuGuru", 0), b.get("tautan"))
    return {"@context": "https://schema.org", "@graph": [
        {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": o} for i, o in enumerate(barang)]},
        A.remah_json([("Beranda", f"{A.SITUS}/"), ("Toko", f"{A.SITUS}/toko/"), (f"Fase {f['kode']}", kanonik)]),
    ]}


def halaman_fase(A, f, toko, katalog):
    p = "../../"
    kode = f["kode"]
    h = toko["harga"]
    info = next((x for x in katalog["fase"] if x["kode"] == kode), {"jenjang": "", "kelas": ""})
    kanonik = f"{A.SITUS}/toko/fase-{kode.lower()}/"
    karya = {k["id"]: k for k in katalog["karya"]}
    judul = f"Toko Rumatika Fase {kode}: Buku, PPT, LKM, dan Modul Ajar Matematika {info['jenjang']}"
    desk = A.ringkas(f.get("ringkas", ""))
    data = data_produk(A, f, toko, kanonik)
    teks = A.kepala_html(p, f"{judul} · Rumatika", desk, kanonik, f"{A.SITUS}/assets/og/rumatika.jpg", False,
                         jenis_og="website", aktif="Toko",
                         tambahan=f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>\n')

    sampul = "".join(f'<img src="{p}{A.E(b["sampul"])}" alt="Sampul Buku Murid Kelas {A.E(b["kelas"])}" width="420" height="600">'
                     for b in f.get("bukuMurid", []) if b.get("sampul"))
    teks += f"""
  <section class="toko-hero">
    <div class="wrap toko-hero-isi">
      <div>
        <nav class="remah" aria-label="Posisi halaman"><a href="{p}#beranda">Beranda</a><span aria-hidden="true">/</span><a href="../">Toko</a><span aria-hidden="true">/</span><span>Fase {A.E(kode)}</span></nav>
        <p class="alis">Toko Rumatika · Fase {A.E(kode)} · {A.E(info['jenjang'] + ' ' + info['kelas'])}</p>
        <h1 class="judul-halaman">{A.E(f.get('judul', ''))}</h1>
        <p class="lead">{A.E(f.get('ringkas', ''))}</p>
        <div class="toko-aksi">
          <a class="tombol tombol-utama" href="#paket">Lihat paket</a>
          <a class="tombol tombol-garis" href="{p}fase/{kode.lower()}/">Coba gimnya gratis</a>
        </div>
      </div>
      <div class="toko-rak" aria-hidden="true">{sampul}</div>
    </div>
  </section>

  <div class="wrap isi-halaman toko-isi">
    <ol class="toko-alur">
      <li><b>Main dulu</b><span>Setiap bab dibuka dengan komik dan kode QR ke gim Rumatika.</span></li>
      <li><b>Baca dan berlatih</b><span>Murid membaca Buku Murid dan berlatih dengan tokoh yang sama.</span></li>
      <li><b>Kerja bersama</b><span>LKM dikerjakan berkelompok di kelas.</span></li>
      <li><b>Guru tinggal mengajar</b><span>PPT siap tayang dan modul ajar sudah disusun per bab.</span></li>
    </ol>
"""
    # paket
    if f.get("paket"):
        teks += ('    <section class="toko-bagian" id="paket"><p class="alis">Paket</p><h2>Paket lengkap, lebih hemat</h2>'
                 '<p class="lead">Semua bahan untuk satu kelas selama satu tahun, ditambah Kunci Guru.</p>'
                 '<div class="grid-paket">' + "".join(kartu_paket(A, p, x) for x in f["paket"]) + "</div></section>\n")
    # buku murid
    if f.get("bukuMurid"):
        kartu = []
        for b in f["bukuMurid"]:
            nama = f"Buku Murid Matematika Kelas {b['kelas']}"
            gambar = f'<img src="{p}{A.E(b["sampul"])}" alt="" loading="lazy" width="420" height="600">' if b.get("sampul") else ""
            kartu.append(f'<article class="produk produk-buku">{gambar}<div><span class="produk-label">Buku Murid</span>'
                         f'<h3>Kelas {A.E(b["kelas"])}</h3><p>{A.E(b.get("keterangan", ""))}</p>'
                         f'<p class="produk-harga">{rupiah(h.get("bukuMurid", 0))}</p>'
                         f'{tombol_beli(A, nama, b.get("tautan", ""))}</div></article>')
        teks += ('    <section class="toko-bagian" id="buku-murid"><p class="alis">Buku Murid</p><h2>Satu buku untuk satu tahun</h2>'
                 '<p class="lead">Tiap bab memuat Ayo Selidiki, Konsep Kunci, Cara Cepat, Awas, Jebakan!, Ayo Berlatih bertingkat, '
                 'Tugas Kelompok, Proyek, Latihan TKA, dan Cermin Diri.</p>'
                 '<div class="grid-produk">' + "".join(kartu) + "</div></section>\n")
    # buku guru
    if f.get("bukuGuru"):
        baris = "".join(
            f'<li><span><b>{A.E(b["elemen"])}</b></span><span class="produk-harga">{rupiah(h.get("bukuGuru", 0))}</span>'
            f'{tombol_beli(A, "MASTERCLASS MATEMATIKA: " + b["elemen"], b.get("tautan", ""), "Beli", "tombol tombol-utama tombol-kecil")}</li>'
            for b in f["bukuGuru"])
        teks += ('    <section class="toko-bagian" id="buku-guru"><p class="alis">Buku Guru per elemen</p>'
                 "<h2>MASTERCLASS MATEMATIKA</h2>"
                 "<p class=\"lead\">Teacher's Complete Teaching Companion: CP, peta konsep, miskonsepsi murid, desain pembelajaran, "
                 "skenario mengajar siap pakai, aktivitas, asesmen, dan refleksi.</p>"
                 f'<ul class="daftar-beli">{baris}</ul></section>\n')
    # per bab
    if f.get("bab"):
        jenis_info = [("PPT", "tautanPpt", "ppt"), ("LKM/LKPD", "tautanLkm", "lkm"), ("Modul Ajar", "tautanModul", "modul")]
        kelompok = {}
        for b in f["bab"]:
            kelompok.setdefault(b["kelas"], []).append(b)
        blok = []
        for i, (kelas, daftar) in enumerate(kelompok.items()):
            baris = []
            for b in daftar:
                gim = ", ".join(f'<a href="{p}k/{A.E(k)}/">{A.E(karya[k]["judul"])}</a>' for k in b.get("karya", []) if k in karya)
                tombol = []
                for label, kolom, kunci in jenis_info:
                    if label in b.get("jenis", []):
                        nama = f"{label} Kelas {kelas} Bab {b['no']}: {b['judul']}"
                        tombol.append(tombol_beli(A, nama, b.get(kolom, ""), f"{label} · {rupiah(h.get(kunci, 0))}",
                                                  "tombol tombol-garis tombol-kecil"))
                nomor = "Bab " + str(b["no"]) if b["judul"] != "Siap TKA" else "Tambahan"
                baris.append(f'<li id="{id_bab(b)}"><div class="bab-judul"><span class="bab-no">{A.E(nomor)}</span>'
                             f'<b>{A.E(b["judul"])}</b>' + (f'<span class="bab-gim">Gim: {gim}</span>' if gim else "") +
                             f'</div><div class="bab-tombol">{"".join(tombol)}</div></li>')
            n_bab = sum(1 for b in daftar if b["judul"] != "Siap TKA")
            ket = f"{n_bab} bab" + (" dan Siap TKA" if n_bab < len(daftar) else "")
            blok.append(f'<details class="kelas-bab"{" open" if i == 0 else ""}><summary>Kelas {A.E(kelas)} '
                        f'<span>{ket}</span></summary><ul class="daftar-bab">{"".join(baris)}</ul></details>')
        teks += ('    <section class="toko-bagian" id="per-bab"><p class="alis">Satuan per bab</p><h2>PPT, LKM, dan Modul Ajar per bab</h2>'
                 '<p class="lead">PPT 42 sampai 72 salindia per bab, bisa disunting, jawaban dan kuis muncul saat diklik. '
                 'LKM bergaya komik dengan tokoh dari gim. Modul Ajar disusun sesuai Buku Murid, kolom nama guru dan sekolah dikosongkan.</p>'
                 + "".join(blok) + "</section>\n")
    # tanya jawab
    wa_tampil = katalog["kontak"].get("waTampil", "")
    tj = [
        ("Berkasnya dalam bentuk apa?", "Buku dan LKM dalam PDF, PPT dalam PPTX yang bisa disunting, Modul Ajar dalam Word."),
        ("Bagaimana cara membeli?", "Tekan Beli, bayar di halaman UTAS, lalu tautan berkas dikirim otomatis ke email Bapak/Ibu."),
        ("Boleh dicetak?", "Boleh, untuk dipakai di kelas sendiri."),
        ("Boleh dibagikan ke guru lain?", "Tidak. Buku dan LKM diberi tanda nama pembeli. Untuk banyak guru, silakan beli per orang atau hubungi kami untuk harga sekolah."),
        ("Sekolah ingin membeli untuk semua guru, bisa?", f"Bisa. Hubungi WhatsApp {wa_tampil} untuk harga sekolah."),
        ("Gim dan MPI-nya berbayar?", "Tidak. Semua gim, MPI, dan lab maya di rumatika.id gratis dan tanpa login."),
    ]
    teks += ('    <section class="toko-bagian" id="tanya-jawab"><p class="alis">Tanya jawab</p><h2>Yang sering ditanyakan</h2>'
             '<div class="tanya-jawab">' + "".join(f"<details><summary>{A.E(q)}</summary><p>{A.E(a)}</p></details>" for q, a in tj) +
             f'</div></section>\n    <section class="toko-penulis"><p class="alis">Penulis</p><h3>{A.E(A.PENULIS)}</h3>'
             '<p>Founder Rumatika. Kepala SMAIT Nurul Ilmi dan guru Matematika SMPIT Nurul Ilmi, Kabupaten Bekasi. '
             'Pengurus MGMP Matematika SMP Kabupaten Bekasi.</p></section>\n  </div>\n')
    teks += skrip_segera(A, katalog["kontak"])
    teks += f'<script src="{p}assets/toko-catat.js" defer></script>\n'
    teks += A.kaki_html(p, katalog["kontak"], f"Halo {katalog['kontak'].get('nama', 'Pak Yunas')}, saya ingin bertanya tentang produk Fase {kode} di Toko Rumatika: ")
    return teks


def halaman_utama(A, toko, katalog):
    p = "../"
    kanonik = f"{A.SITUS}/toko/"
    ada = {f["kode"]: f for f in toko["fase"]}
    desk = "Buku Murid, Buku Guru, PPT, LKM, dan Modul Ajar Matematika SD, SMP, dan SMA yang terhubung dengan gim dan MPI gratis di rumatika.id."
    data = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Toko Rumatika", "description": desk, "url": kanonik, "inLanguage": "id"},
        A.remah_json([("Beranda", f"{A.SITUS}/"), ("Toko", kanonik)])]}
    teks = A.kepala_html(p, "Toko Rumatika: Perangkat Ajar Matematika SD, SMP, SMA", desk, kanonik,
                         f"{A.SITUS}/assets/og/rumatika.jpg", False, jenis_og="website", aktif="Toko",
                         tambahan=f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>\n')
    wa = katalog["kontak"].get("wa", "")
    jenjang = {}
    for info in katalog["fase"]:
        jenjang.setdefault(info["jenjang"], []).append(info)
    blok = []
    for nama_j, daftar in jenjang.items():
        kartu = []
        for info in daftar:
            kode = info["kode"]
            if kode in ada:
                f = ada[kode]
                sampul = "".join(f'<img src="{p}{A.E(b["sampul"])}" alt="" loading="lazy" width="84" height="120">'
                                 for b in f.get("bukuMurid", []) if b.get("sampul"))
                harga = min((x["harga"] for x in f.get("paket", [])), default=None)
                kartu.append(f'<a class="fase-toko" href="fase-{kode.lower()}/"><span class="fase-toko-huruf">{kode}</span>'
                             f'<div class="paket-sampul">{sampul}</div><h3>Fase {kode} · {A.E(info["kelas"])}</h3>'
                             f'<p>{A.E(f.get("ringkas", ""))}</p>'
                             + (f'<p class="produk-harga">Paket mulai {rupiah(harga)}</p>' if harga else "") +
                             '<span class="tombol tombol-utama">Lihat perangkat ajar</span></a>')
            else:
                PRODUK.append(f"Fase {kode}")
                pesan = quote(f"Halo Pak Yunas, saya menunggu perangkat ajar Matematika Fase {kode} di Toko Rumatika. Mohon kabari saya jika sudah tersedia.")
                kartu.append(f'<div class="fase-toko fase-toko-segera"><span class="fase-toko-huruf">{kode}</span>'
                             f'<span class="label-segera">Segera hadir</span><h3>Fase {kode} · {A.E(info["kelas"])}</h3>'
                             f'<p>{A.E(info.get("ringkas", ""))}</p>'
                             f'<a class="tombol tombol-garis" data-produk="Fase {kode}" data-minat href="https://wa.me/{A.E(wa)}?text={pesan}" target="_blank" rel="noopener">Kabari saya</a></div>')
        blok.append(f'<section class="toko-bagian"><h2>{A.E(nama_j)}</h2><div class="grid-fase-toko">{"".join(kartu)}</div></section>')
    sorot = [(f, x) for f in toko["fase"] for x in f.get("paket", []) if x.get("sorot")]
    teks += f"""
  <div class="kepala-halaman">
    <div class="wrap">
      <nav class="remah" aria-label="Posisi halaman"><a href="{p}#beranda">Beranda</a><span aria-hidden="true">/</span><span>Toko</span></nav>
      <p class="alis">Toko Rumatika</p>
      <h1 class="judul-halaman">Perangkat ajar Matematika untuk guru</h1>
      <p class="lead">{A.E(desk)} Gim dan MPI-nya tetap gratis, selamanya.</p>
    </div>
  </div>
  <div class="wrap isi-halaman toko-isi">
"""
    if sorot:
        teks += ('    <section class="toko-bagian"><p class="alis">Paling hemat</p><h2>Paket pilihan</h2><div class="grid-paket">' +
                 "".join(kartu_paket(A, p, x) for _, x in sorot) + "</div></section>\n")
    teks += "    " + "\n    ".join(blok) + "\n"
    teks += """    <section class="toko-bagian"><p class="alis">Cara membeli</p><h2>Tiga langkah</h2>
      <ol class="toko-alur"><li><b>Pilih produk</b><span>Paket per kelas, paket satu fase, atau satuan per bab.</span></li>
      <li><b>Bayar di UTAS</b><span>Tombol Beli membuka halaman bayar: QRIS, e-wallet, atau transfer bank.</span></li>
      <li><b>Terima berkas</b><span>Tautan berkas dikirim otomatis ke email Bapak/Ibu.</span></li></ol></section>
  </div>
"""
    teks += skrip_segera(A, katalog["kontak"])
    teks += f'<script src="{p}assets/toko-catat.js" defer></script>\n'
    teks += A.kaki_html(p, katalog["kontak"], f"Halo {katalog['kontak'].get('nama', 'Pak Yunas')}, saya ingin bertanya tentang Toko Rumatika: ")
    return teks


def tulis(A, katalog):
    """Membuat halaman toko. Mengembalikan daftar alamat untuk sitemap."""
    akar = A.AKAR
    toko = baca(akar)
    PRODUK.clear()
    folder = akar / "toko"
    folder.mkdir(exist_ok=True)
    (folder / "index.html").write_text(halaman_utama(A, toko, katalog), encoding="utf-8")
    ada = set()
    for f in toko["fase"]:
        nama = f"fase-{f['kode'].lower()}"
        ada.add(nama)
        (folder / nama).mkdir(exist_ok=True)
        (folder / nama / "index.html").write_text(halaman_fase(A, f, toko, katalog), encoding="utf-8")
    for lama in folder.iterdir():
        if lama.is_dir() and lama.name not in ada:
            shutil.rmtree(lama)
    (akar / "data" / "toko-produk.json").write_text(json.dumps(PRODUK, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    # untuk portal (tombol di Ruang Fase)
    (akar / "data" / "toko.js").write_text(
        "/* Dibuat otomatis oleh alat/artikel.py dari data/konten/toko.json. Jangan diedit manual. */\n"
        "window.RUMATIKA_TOKO = " + json.dumps({f["kode"]: f"toko/fase-{f['kode'].lower()}/" for f in toko["fase"]}) + ";\n",
        encoding="utf-8")
    return [f"{A.SITUS}/toko/"] + [f"{A.SITUS}/toko/fase-{f['kode'].lower()}/" for f in toko["fase"]]
