"""Halaman Toko Rumatika: rumatika.id/toko/ dan rumatika.id/toko/fase-<x>/.

Dipanggil oleh alat/artikel.py (jangan dijalankan sendiri). Sumber data: data/konten/toko.json,
bisa diisi dari /admin. Pembayaran dan pengiriman berkas ada di UTAS; tombol "Beli" membuka
tautan bayar UTAS. Tautan yang masih kosong memunculkan jendela "Segera hadir".

Hasil: toko/index.html, toko/fase-<x>/index.html, data/toko.js (dibaca portal untuk tombol
di Ruang Fase), data/toko-produk.json (nama produk yang boleh dihitung worker/toko.js). Jangan diedit manual.
"""

import json
import re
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


def iklan(toko):
    """Isi iklan Toko di beranda. Hanya produk yang tautan belinya sudah ada; kosong jika `iklan` di toko.json dimatikan."""
    if not toko.get("iklan", True):
        return []
    w = [x for x in toko.get("worksheet", []) if x.get("tautan")]
    p = [x for f in toko["fase"] for x in f.get("paket", []) if x.get("tautan") and x["nama"].startswith("Paket Lengkap Kelas ")]
    hasil = []
    if w:
        k = [str(x["kelas"]) for x in w]
        hasil.append({"untuk": "Untuk latihan murid", "judul": "Worksheet Matematika Kelas " + (k[0] if len(k) == 1 else f"{k[0]} sampai {k[-1]}"),
                      "isi": "50 lembar kerja per kelas, lengkap dengan kunci jawaban.", "harga": rupiah(toko["harga"]["worksheet"]) + " per kelas",
                      "ke": "worksheet", "sampul": [w[i]["sampul"] for i in sorted({0, len(w) // 2, len(w) - 1})]})
    if p:
        k, h = [x["nama"].rsplit(" ", 1)[1] for x in p], sorted({x["harga"] for x in p})
        hasil.append({"untuk": "Untuk guru", "judul": "Paket Lengkap Kelas " + (k[0] if len(k) == 1 else ", ".join(k[:-1]) + " dan " + k[-1]),
                      "isi": "Buku Murid, PPT, dan lembar kerja untuk satu tahun.", "harga": ("mulai " if len(h) > 1 else "") + rupiah(h[0]) + " per kelas",
                      "ke": "paket", "sampul": [x["sampul"][0] for x in p[:3]]})
    return hasil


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


def buku_guru(f):
    return f.get("bukuGuru", []) if f.get("tampilBukuGuru", True) else []


def paket_worksheet(toko, kode=None):
    return [x for x in toko.get("paketWorksheet", []) if kode is None or kode in x.get("fase", [])]


def jenis_bab(f):
    """Jenis berkas per bab yang dijual di fase ini, dengan sebutan yang dipakai di jenjangnya."""
    ada = {j for b in f.get("bab", []) for j in b.get("jenis", [])}
    lkm = "LKPD" if f["kode"] in ("E", "F") else "LKM"
    return [n for k, n in (("PPT", "PPT"), ("LKM/LKPD", lkm), ("Modul Ajar", "Modul Ajar")) if k in ada]


def gabung(daftar):
    if len(daftar) < 2:
        return "".join(daftar)
    return (", ".join(daftar[:-1]) + ("," if len(daftar) > 2 else "") + " dan " + daftar[-1])


GIM_DEPAN = ["pasar-buah-kecil", "duel-kartu-perkalian", "kurir-kilat", "misi-perkemahan"]
GIM_FASE = {
    "A": ["pasar-buah-kecil"],
    "B": ["duel-kartu-perkalian", "benteng-perkalian", "lab-pecahan-senilai", "jam-ajaib"],
    "C": ["kurir-kilat", "arsitek-kota-balok", "pasar-diskon", "dapur-kue-nusantara"],
    "D": ["misi-perkemahan", "resep-rahasia-x", "operasi-sigap", "jejak-pola"],
    "E": ["lift-nenek-ke-bintang", "roti-jam-tiga-pagi", "konsultan-muda", "titik-puncak"],
    "F": ["kota-seribu-cara", "bianglala-tepi-laut", "lab-regresi", "rel-terakhir-ke-puncak"],
}
SAMPUL_LKPD = ["bianglala", "kota-seribu-cara", "rel-terakhir"]
CONTOH_LKPD = [("lab-regresi", "Awan Titik, Lab Regresi"), ("kota-seribu-cara", "Paket Makan Siang, Kota Seribu Cara"),
               ("bianglala", "Roda Radian, Bianglala di Tepi Laut"), ("rel-terakhir", "Tebing Batas, Rel Terakhir ke Puncak")]


def rapat(teks):
    """Menjaga "Kelas X" tetap satu baris."""
    return re.sub(r"\bKelas (?=\w{1,4}\b)", "Kelas\u00a0", teks)


def gambar(A, p, alamat, alt="", lebar=420, tinggi=594, malas=True):
    return (f'<img src="{p}{A.E(alamat)}" alt="{A.E(alt)}" width="{lebar}" height="{tinggi}"' + (' loading="lazy"' if malas else "") + ">")


def pembuka(A, remah, judul, lead, tombol, rak):
    """Bagian pembuka: judul besar di kiri, sampul bertumpuk di kanan."""
    return (f'<section class="tk-buka"><div class="wrap"><nav class="remah" aria-label="Posisi halaman">{remah}</nav><div class="tk-buka-isi"><div>'
            f'<h1>{A.E(rapat(judul))}</h1><p class="lead">{A.E(lead)}</p><div class="tk-aksi">{tombol}</div></div>'
            f'<div class="tk-rak">{rak}</div></div></div></section>\n')


def bagian(isi, id_="", kelas=""):
    return f'<section class="tk-bagian {kelas}"' + (f' id="{id_}"' if id_ else "") + f'><div class="wrap">{isi}</div></section>\n'


def kepala_bagian(judul, lead=""):
    return f"<h2>{rapat(judul)}</h2>" + (f'<p class="lead">{lead}</p>' if lead else "")


def contoh_lembar(A, p, daftar):
    """daftar: (alamat gambar, keterangan). Ketuk untuk membuka gambar besar."""
    return ('<div class="tk-contoh">' + "".join(
        f'<a href="{p}{A.E(g)}" target="_blank" rel="noopener">{gambar(A, p, g, "Contoh " + k, 900, 1272)}<span>{A.E(rapat(k))}</span></a>'
        for g, k in daftar) + "</div>")


def keunggulan(daftar):
    return '<div class="tk-unggul">' + "".join(f"<div><h3>{a}</h3><p>{b}</p></div>" for a, b in daftar) + "</div>"


def bagian_contoh_worksheet(A, p, toko, kode=None):
    pilih = [c for c in toko.get("contoh", []) if (c.get("utama") if kode is None else c["fase"] == kode)]
    if not pilih:
        return ""
    return bagian(kepala_bagian("Lihat dulu isinya", "Lembar asli dari worksheet. Ketuk untuk memperbesar.") +
                  contoh_lembar(A, p, [(c["gambar"], f'{c["judul"]}, Kelas {c["kelas"]}') for c in pilih]) +
                  keunggulan([("Satu lembar, satu keterampilan", "Petunjuknya singkat, dan banyak lembar dibuka dengan contoh. Anak bisa mulai dari materi yang belum dikuasai."),
                              ("Kunci semua lembar", "Berkas kunci terpisah, 14 halaman tiap kelas. Orang tua dan guru bisa langsung memeriksa."),
                              ("Terhubung ke gim gratis", "Kode QR di beberapa lembar membuka gim dan media belajar di rumatika.id.")]), "contoh", "tk-putih")


def bagian_worksheet(A, p, toko, kode=None):
    """Kartu worksheet per kelas. Tanpa kode fase: semua kelas (halaman depan Toko)."""
    daftar = [w for w in toko.get("worksheet", []) if kode is None or w["fase"] == kode]
    if not daftar:
        return ""
    harga = rupiah(toko["harga"].get("worksheet", 0))
    kartu = {}
    for w in daftar:
        nama = f"Worksheet Matematika {w['jenjang']} Kelas {w['kelas']}"
        materi = w.get("isi", "").replace("; ", ", ")
        kartu.setdefault(w["jenjang"], []).append(
            f'<article class="tk-kartu">{gambar(A, p, w["sampul"], "Sampul " + nama)}<div><h3>{A.E(w["jenjang"])} Kelas {A.E(w["kelas"])}</h3>'
            f'<p>{A.E(materi)}</p><p class="tk-harga">{harga}</p></div>{tombol_beli(A, nama, w.get("tautan", ""))}</article>')
    grid = "".join((f'<h3 class="tk-sub">{A.E(j)}</h3>' if len(kartu) > 1 else "") + f'<div class="tk-grid {"tk-dua" if len(k) == 2 else "tk-tiga"}">{"".join(k)}</div>'
                   for j, k in kartu.items())
    judul = "Worksheet per kelas" if kode == "D" else "Pilih kelasnya"
    return bagian(kepala_bagian(judul, "Tiap kelas berisi 50 lembar kerja, piagam, dan kunci jawaban. PDF ukuran A4.") + grid, "worksheet")


def kartu_paket(A, p, paket, satuan="paket"):
    sampul = paket.get("sampul", [])
    deret = "".join(gambar(A, p, x) for x in sampul)
    hemat = (f'<small>Hemat {rupiah(paket["hargaCoret"] - paket["harga"])} dibanding beli terpisah</small>' if paket.get("hargaCoret") else "")
    sorot = paket.get("sorot") and paket.get("tautan")
    pita = '<span class="tk-pita">Paling hemat</span>' if sorot else ""
    isi = "".join(f"<li>{A.E(x)}</li>" for x in paket.get("isi", []))
    return (f'<article class="tk-paket{" tk-sorot" if sorot else ""}">{pita}<div class="tk-deret{" tk-satu" if len(sampul) == 1 else ""}">{deret}</div>'
            f'<h3>{A.E(rapat(paket["nama"]))}</h3><ul>{isi}</ul><p class="tk-harga">{rupiah(paket["harga"])}{hemat}</p>'
            f'{tombol_beli(A, paket["nama"], paket.get("tautan", ""), "Beli " + satuan)}</article>')


def bagian_paket(A, p, judul, lead, daftar, id_):
    if not daftar:
        return ""
    n = {1: "tk-lebar", 2: "tk-dua", 3: "tk-tiga"}.get(len(daftar), "tk-empat")
    return bagian(kepala_bagian(judul, lead) + f'<div class="tk-grid {n}">{"".join(kartu_paket(A, p, x) for x in daftar)}</div>', id_, "tk-malam")


def bagian_perangkat(A, p, toko, buku, kode, judul, lead, ke_paket="#paket"):
    """Contoh isi perangkat ajar. PPT, LKM/LKPD, dan Modul Ajar hanya lewat Paket Lengkap (keputusan pemilik, 26 Desember 2026)."""
    s = "assets/img/toko/contoh-"
    beli = "".join(tombol_beli(A, f"Buku Murid Matematika Kelas {b['kelas']}", b.get("tautan", ""), f"Beli Kelas {b['kelas']}" if len(buku) > 1 else "Beli Buku Murid")
                   for b in buku)
    ada = f'<a class="tombol tombol-garis" href="{ke_paket}">Ada di Paket Lengkap</a>'
    harga = f'<p class="tk-harga">{rupiah(toko["harga"].get("bukuMurid", 0))}<small class="tk-ket">per kelas, PDF</small></p>'
    if kode in ("E", "F"):
        n = "10" if kode == "E" else "11"
        salindia = "46 sampai 64" if kode == "E" else "47 sampai 57"
        isi = [(s + f"buku-murid-{n}.webp", 1273, "Buku Murid", "Murid menyelidiki, menemukan konsep, melihat contoh, lalu berlatih bertingkat. Ada Cara Cepat dan Awas, Jebakan!", harga + f'<div class="tk-aksi">{beli}</div>'),
               (s + f"ppt-{n}.webp", 506, "PPT", f"{salindia} salindia per bab, bisa disunting. Ada latihan beserta jawabannya, kuis, dan tiket keluar.", ada),
               (s + f"lkpd-{n}.webp", 1273, "LKPD", "Lembar kerja bercerita dengan tokoh yang sama, untuk dikerjakan sendiri atau berkelompok.", ada)]
    else:
        isi = [(s + "buku-murid-7.webp", 1272, "Buku Murid", "Murid menyelidiki, menemukan konsep, melihat contoh, lalu berlatih bertingkat. Ada Cara Cepat dan Awas, Jebakan!", harga + f'<div class="tk-aksi">{beli}</div>'),
               (s + "ppt-7.webp", 506, "PPT", "Salindia untuk setiap bab, bisa disunting. Ada latihan beserta jawabannya, kuis, dan tiket keluar.", ada),
               (s + "lkm-7.webp", 1272, "LKM", "Lembar kerja bercerita dengan tokoh yang sama, untuk dikerjakan sendiri atau berkelompok.", ada),
               (s + "modul-7.webp", 1272, "Modul Ajar", "Langkah tiap pertemuan, asesmen, rubrik, dan diferensiasi. Format Word, jadi bisa disesuaikan dengan kelas Anda.", ada)]
    kartu = "".join(f'<article class="tk-contoh-alat"><a class="tk-bingkai" href="{p}{g}" target="_blank" rel="noopener">{gambar(A, p, g, "Contoh isi " + n, 900, t)}</a>'
                    f"<div><h3>{n}</h3><p>{d}</p>{b}</div></article>" for g, t, n, d, b in isi)
    return bagian(kepala_bagian(judul, lead) + f'<div class="tk-grid {"tk-tiga" if len(isi) == 3 else "tk-dua"}">{kartu}</div>', "isi-paket", "tk-putih")


def bagian_bab(A, p, f, karya):
    if not f.get("bab"):
        return ""
    kelompok = {}
    for b in f["bab"]:
        kelompok.setdefault(b["kelas"], []).append(b)
    blok = []
    for kelas, daftar in kelompok.items():
        baris = []
        for b in daftar:
            gim = ", ".join(f'<a href="{p}k/{A.E(k)}/">{A.E(karya[k]["judul"])}</a>' for k in b.get("karya", []) if k in karya)
            nomor = "Bab " + str(b["no"]) if b["judul"] != "Siap TKA" else "Tambahan"
            baris.append(f'<li id="{id_bab(b)}"><span>{A.E(nomor)}</span><div><b>{A.E(b["judul"])}</b>' + (f"<small>Gim dan MPI: {gim}</small>" if gim else "") + "</div></li>")
        n_bab = sum(1 for b in daftar if b["judul"] != "Siap TKA")
        ket = f"{n_bab} bab" + (" dan Siap TKA" if n_bab < len(daftar) else "")
        blok.append(f'<details class="tk-bab"{" open" if len(kelompok) == 1 else ""}><summary>Kelas {A.E(kelas)} <span>{ket}</span></summary><ol>{"".join(baris)}</ol></details>')
    return bagian(kepala_bagian("Bab yang dibahas", f"Setiap bab punya {A.E(gabung(jenis_bab(f)))} di dalam Paket Lengkap, dan gim atau MPI gratis untuk murid.") +
                  "".join(blok), "per-bab")


def bagian_bundel(A, p, f):
    if not f.get("bundel"):
        return ""
    kartu = "".join(
        f'<article class="tk-bundel">{gambar(A, p, b["gambar"], "", 800, 600)}<div><h3>{A.E(b["nama"])}</h3><p>{A.E(b.get("keterangan", ""))}</p>'
        f'<details><summary>Lihat {len(b.get("judul", []))} judulnya</summary><p>{A.E(", ".join(b.get("judul", [])))}</p></details>'
        f'<p class="tk-harga">{rupiah(b["harga"])}</p>{tombol_beli(A, b["nama"], b.get("tautan", ""), "Beli bundel")}</div></article>'
        for b in f["bundel"])
    return bagian(kepala_bagian("Lembar kerja untuk gim dan MPI" if f["kode"] != "F" else "Semua LKPD dalam satu bundel",
                                "Murid memainkan karyanya gratis di rumatika.id, lalu mengerjakan LKPD-nya.") + kartu, "bundel", "tk-malam" if f["kode"] == "F" else "")


def bagian_buku_guru(A, f, h):
    if not buku_guru(f):
        return ""
    baris = "".join(f'<li><b>{A.E(b["elemen"])}</b><span>{rupiah(h.get("bukuGuru", 0))}</span>'
                    f'{tombol_beli(A, "MASTERCLASS MATEMATIKA: " + b["elemen"], b.get("tautan", ""), "Beli", "tombol tombol-utama tombol-kecil")}</li>' for b in buku_guru(f))
    return bagian(kepala_bagian("Buku Guru MASTERCLASS MATEMATIKA", "Teacher's Complete Teaching Companion: CP, peta konsep, miskonsepsi murid, desain pembelajaran, "
                                "skenario mengajar siap pakai, aktivitas, asesmen, dan refleksi.") + f'<ul class="tk-daftar">{baris}</ul>', "buku-guru")


def bagian_gim(A, p, karya, daftar, judul, lead, tautan, teks):
    kartu = "".join(f'<a href="{p}k/{A.E(i)}/">{gambar(A, p, karya[i]["sampul"], "", 960, 540)}<span>{A.E(karya[i]["judul"])}</span></a>'
                    for i in daftar if i in karya and karya[i].get("sampul"))
    return bagian(f'<div class="tk-gim"><div>{kepala_bagian(judul, lead)}<div class="tk-aksi"><a class="tombol tombol-garis" href="{tautan}">{teks}</a></div></div>'
                  f'<div class="tk-gim-kartu{" tk-tunggal" if len(daftar) == 1 else ""}">{kartu}</div></div>')


def bagian_fase(A, p, katalog, aktif=None):
    isi = "".join(f'<a href="{p}toko/fase-{i["kode"].lower()}/"' + (' aria-current="page"' if i["kode"] == aktif else "") +
                  f'><b>{A.E(i["jenjang"])} {A.E(i["kelas"])}</b><span>Fase {i["kode"]}</span></a>' for i in katalog["fase"])
    return bagian(f'<h2>{"Cari menurut fase" if aktif is None else "Fase lainnya"}</h2><nav class="tk-fase" aria-label="Toko per fase">{isi}</nav>', "per-fase")


def bagian_tanya(A, katalog, daftar):
    wa_tampil = katalog["kontak"].get("waTampil", "")
    daftar = daftar + [
        ("Bagaimana cara membeli?", "Tekan Beli, bayar di halaman UTAS dengan QRIS, e-wallet, atau transfer bank, lalu tautan berkas dikirim otomatis ke email Anda."),
        ("Boleh dibagikan ke orang lain?", f"Tidak. Satu pembelian untuk satu orang. Sekolah yang ingin membeli untuk banyak guru bisa menghubungi WhatsApp {wa_tampil}."),
        ("Gim dan MPI-nya berbayar?", "Tidak. Semua gim, MPI, dan lab maya di rumatika.id gratis dan bisa dibuka tanpa akun."),
    ]
    return bagian('<div class="tk-tanya"><h2>Yang sering ditanyakan</h2>' + "".join(f"<details><summary>{A.E(q)}</summary><p>{A.E(a)}</p></details>" for q, a in daftar) +
                  f'<p class="tk-penulis">Disusun oleh {A.E(A.PENULIS)}, Founder Rumatika. Kepala SMAIT Nurul Ilmi dan guru Matematika SMPIT Nurul Ilmi, Kabupaten Bekasi.</p></div>', "tanya-jawab", "tk-putih")


TANYA_WORKSHEET = [("Berkasnya dalam bentuk apa?", "PDF ukuran A4. Paket dikirim dalam satu ZIP yang berisi PDF tiap kelas."),
                   ("Harus dicetak berwarna?", "Tidak. Hitam putih juga bisa, tetapi lembar yang meminta murid melihat warna lebih jelas jika dicetak berwarna."),
                   ("Boleh dicetak berulang kali?", "Boleh, untuk anak sendiri atau murid di kelas Anda.")]
TANYA_GURU = [("Berkasnya dalam bentuk apa?", "Buku, LKM, dan LKPD dalam PDF, PPT dalam PPTX yang bisa disunting, Modul Ajar dalam Word dan PDF."),
              ("Bisa membeli PPT atau lembar kerja saja?", "Tidak. PPT, lembar kerja, dan Modul Ajar hanya ada di Paket Lengkap. Buku Murid bisa dibeli sendiri."),
              ("Boleh dicetak?", "Boleh, untuk dipakai di kelas sendiri.")]


TANYA_XI = [("Paket Kelas XI untuk Matematika Tingkat Lanjut?", "Bukan. Buku Murid dan Paket Lengkap Kelas XI membahas Matematika umum."),
            ("Apa beda Paket Lengkap Kelas XI dan Bundel LKPD Fase F?", "Paket Lengkap berisi buku, PPT, LKPD, dan kunci untuk mengajar Kelas XI. Bundel hanya berisi 34 LKPD Kelas XI dan XII beserta kuncinya. Delapan LKPD di dalam Paket Lengkap juga ada di bundel.")]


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
    for w in toko.get("worksheet", []):
        if w["fase"] == f["kode"]:
            tambah(f"Worksheet Matematika {w['jenjang']} Kelas {w['kelas']}", h.get("worksheet", 0), w.get("tautan"), w.get("sampul"))
    for x in paket_worksheet(toko, f["kode"]):
        tambah(x["nama"], x["harga"], x.get("tautan"), (x.get("sampul") or [None])[0])
    for b in f.get("bundel", []):
        tambah(b["nama"], b["harga"], b.get("tautan"), b.get("gambar"))
    for b in buku_guru(f):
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
    lembar = [w for w in toko.get("worksheet", []) if w["fase"] == kode]
    jenis = (["Buku Murid"] if f.get("bukuMurid") else []) + jenis_bab(f) + (["Worksheet"] if lembar else [])
    judul = f"Toko Rumatika Fase {kode}: {gabung(jenis or ['LKPD'])} Matematika {info['jenjang']} {info['kelas']}"
    data = data_produk(A, f, toko, kanonik)
    teks = A.kepala_html(p, f"{judul} · Rumatika", A.ringkas(f.get("ringkas", "")), kanonik, f"{A.SITUS}/assets/og/rumatika.jpg", False,
                         jenis_og="website", aktif="Toko",
                         tambahan=f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>\n')
    remah = (f'<a href="{p}#beranda">Beranda</a><span aria-hidden="true">/</span><a href="../">Toko</a><span aria-hidden="true">/</span>'
             f'<span>Fase {A.E(kode)}, {A.E(info["jenjang"])} {A.E(info["kelas"])}</span>')
    utama = lambda ke, t: f'<a class="tombol tombol-utama" href="#{ke}">{t}</a>'
    kedua = lambda ke, t: f'<a class="tombol tombol-garis" href="#{ke}">{t}</a>'
    if f.get("paket"):
        murah = min(x["harga"] for x in f["paket"])
        tombol = utama("paket", f"Lihat paket {rupiah(murah)}") + kedua("isi-paket", "Lihat contoh isinya")
        rak = [(b["sampul"], f"Sampul Buku Murid Kelas {b['kelas']}") for b in f.get("bukuMurid", []) if b.get("sampul")]
    elif lembar:
        tombol = utama("worksheet", "Pilih kelas") + kedua("contoh", "Lihat contoh lembarnya")
        rak = [(w["sampul"], f"Sampul worksheet Kelas {w['kelas']}") for w in lembar]
    else:
        tombol = utama("bundel", "Lihat bundel") + kedua("contoh", "Lihat contoh isinya")
        rak = [(f"assets/img/toko/sampul-lkpd-{n}.webp", "Sampul LKPD") for n in SAMPUL_LKPD]
    if len(rak) == 1 and f.get("bukuMurid"):
        n = "11" if kode == "F" else "10"
        rak = [(f"assets/img/toko/contoh-lkpd-{n}.webp", "Contoh LKPD")] + rak + [(f"assets/img/toko/contoh-buku-murid-{n}.webp", "Contoh halaman Buku Murid")]
    teks += '<div class="tk">\n' + pembuka(A, remah, f.get("judul", ""), f.get("ringkas", ""), tombol, "".join(gambar(A, p, g, a, malas=False) for g, a in rak))
    if f.get("bukuMurid"):
        awal = {"D": ("Contoh dari Bab 1 Kelas VII, Bilangan Bulat", "Tokohnya Regu Elang di perkemahan. Cerita yang sama muncul di buku, salindia, lembar kerja, dan gimnya. Ketuk gambar untuk memperbesar."),
                "E": ("Contoh dari Bab 1, Bilangan Berpangkat dan Bentuk Akar", "Tokohnya Nara dan Nenek di planetarium. Cerita yang sama muncul di buku, salindia, lembar kerja, dan MPI-nya. Ketuk gambar untuk memperbesar."),
                "F": ("Contoh dari Bab 1 Kelas XI, Komposisi Fungsi dan Fungsi Invers", "Tokohnya Boneka dan Bibi di toko kado. Cerita yang sama muncul di buku, salindia, lembar kerja, dan MPI-nya. Ketuk gambar untuk memperbesar.")}
        teks += bagian_perangkat(A, p, toko, f["bukuMurid"], kode, *awal.get(kode, ("Lihat dulu isinya", "")))
        teks += bagian_paket(A, p, "Ambil lengkap untuk satu kelas", "Semua bahan untuk satu tahun dalam satu pembelian. Worksheet dijual terpisah." if lembar else "Semua bahan untuk satu tahun dalam satu pembelian.", f.get("paket", []), "paket")
        teks += bagian_bab(A, p, f, karya)
    teks += bagian_buku_guru(A, f, h)
    teks += bagian_contoh_worksheet(A, p, toko, kode)
    teks += bagian_worksheet(A, p, toko, kode)
    teks += bagian_paket(A, p, "Punya anak atau murid di beberapa kelas?", "Isi paket sama dengan worksheet satuan, lengkap dengan kunci tiap kelas.", paket_worksheet(toko, kode), "paket-worksheet")
    if kode == "F":
        teks += bagian(kepala_bagian("Contoh isi bundel LKPD", "Halaman asli dari empat LKPD. Ketuk untuk memperbesar.") +
                       contoh_lembar(A, p, [(f"assets/img/toko/contoh-lkpd-{g}.webp", k) for g, k in CONTOH_LKPD]) +
                       keunggulan([("Dibuka dengan cerita", "Tokoh dan masalahnya sama dengan yang ada di gim atau MPI."),
                                   ("Amati, temukan, terapkan", "Murid menemukan aturannya sendiri sebelum berlatih."),
                                   ("Bisa tanpa gawai", "Semua misi tetap dapat dikerjakan di kertas.")]), "contoh", "tk-putih")
    teks += bagian_bundel(A, p, f)
    teks += bagian_gim(A, p, karya, GIM_FASE.get(kode, []), "Gimnya gratis, dan bisa dicoba sekarang", "Buka dulu gim dan media belajarnya sebelum membeli. Murid memainkannya tanpa akun.",
                       f"{p}fase/{kode.lower()}/", f"Semua karya Fase {A.E(kode)}")
    teks += bagian_tanya(A, katalog, TANYA_GURU + (TANYA_XI if kode == "F" else []) if f.get("bukuMurid") else TANYA_WORKSHEET if lembar else [("Berkasnya dalam bentuk apa?", "PDF ukuran A4 di dalam ZIP."), ("Boleh dicetak?", "Boleh, untuk dipakai di kelas sendiri.")])
    teks += bagian_fase(A, p, katalog, kode) + "</div>\n"
    teks += skrip_segera(A, katalog["kontak"])
    teks += f'<script src="{p}assets/toko-catat.js" defer></script>\n'
    teks += A.kaki_html(p, katalog["kontak"], f"Halo {katalog['kontak'].get('nama', 'Pak Yunas')}, saya ingin bertanya tentang produk Fase {kode} di Toko Rumatika: ")
    return teks


def halaman_utama(A, toko, katalog):
    p = "../"
    kanonik = f"{A.SITUS}/toko/"
    karya = {k["id"]: k for k in katalog["karya"]}
    desk = "Worksheet SD dan SMP, Buku Murid, dan Paket Lengkap Matematika per kelas (Buku, PPT, LKM atau LKPD) yang terhubung dengan gim dan MPI gratis di rumatika.id."
    data = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Toko Rumatika", "description": desk, "url": kanonik, "inLanguage": "id"},
        A.remah_json([("Beranda", f"{A.SITUS}/"), ("Toko", kanonik)])]}
    teks = A.kepala_html(p, "Toko Rumatika: Worksheet dan Perangkat Ajar Matematika SD, SMP, SMA", desk, kanonik,
                         f"{A.SITUS}/assets/og/rumatika.jpg", False, jenis_og="website", aktif="Toko",
                         tambahan=f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>\n')
    buku = [b for f in toko["fase"] for b in f.get("bukuMurid", [])]
    lengkap = [x for f in toko["fase"] for x in f.get("paket", []) if x.get("tautan")]
    rak = [("assets/img/toko/worksheet-kelas-1.webp", "Sampul worksheet Kelas 1"), ("assets/img/toko/buku-murid-kelas-7.webp", "Sampul Buku Murid Kelas VII"),
           ("assets/img/toko/worksheet-kelas-5.webp", "Sampul worksheet Kelas 5")]
    remah = f'<a href="{p}#beranda">Beranda</a><span aria-hidden="true">/</span><span>Toko</span>'
    teks += '<div class="tk">\n' + pembuka(
        A, remah, "Latihan untuk murid, bahan mengajar untuk guru",
        "Worksheet Kelas 1 sampai IX untuk berlatih di rumah atau di kelas, dan Paket Lengkap Kelas VII sampai " + lengkap[-1]["nama"].split()[-1] + " untuk mengajar satu tahun. Semuanya terhubung ke gim gratis di rumatika.id.",
        '<a class="tombol tombol-utama" href="#worksheet">Cari worksheet</a><a class="tombol tombol-garis" href="#isi-paket">Lihat bahan mengajar</a>',
        "".join(gambar(A, p, g, a, malas=False) for g, a in rak))
    teks += bagian_contoh_worksheet(A, p, toko)
    teks += bagian_worksheet(A, p, toko)
    teks += bagian_paket(A, p, "Punya anak atau murid di beberapa kelas?", "Isi paket sama dengan worksheet satuan, lengkap dengan kunci tiap kelas.", paket_worksheet(toko), "paket-worksheet")
    teks += bagian_perangkat(A, p, toko, buku, None, "Untuk guru: bahan mengajar satu tahun", "Contoh dari Bab 1 Kelas VII. Cerita yang sama muncul di buku, salindia, lembar kerja, dan gimnya. Ketuk gambar untuk memperbesar.")
    teks += bagian_paket(A, p, "Paket Lengkap untuk satu kelas", "Buku Murid, PPT, lembar kerja, dan Kunci Guru dalam satu pembelian. Kelas VII sampai IX juga berisi Modul Ajar.", lengkap, "paket")
    teks += bagian_gim(A, p, karya, GIM_DEPAN, "Gimnya gratis, dan bisa dicoba sekarang", "Gim, MPI, dan lab maya di rumatika.id bisa dibuka tanpa akun.", f"{p}#semua-karya", "Lihat semua karya")
    teks += bagian_tanya(A, katalog, [("Berkasnya dalam bentuk apa?", "Worksheet, buku, dan lembar kerja dalam PDF. PPT dalam PPTX yang bisa disunting, Modul Ajar dalam Word dan PDF."),
                                      ("Bisa membeli PPT atau lembar kerja saja?", "Tidak. PPT, lembar kerja, dan Modul Ajar hanya ada di Paket Lengkap. Buku Murid dan worksheet bisa dibeli sendiri."),
                                      ("Boleh dicetak?", "Boleh, untuk anak sendiri atau murid di kelas Anda.")])
    teks += bagian_fase(A, p, katalog) + "</div>\n"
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
    # untuk portal (tombol di Ruang Fase dan iklan Toko saat beranda dibuka)
    (akar / "data" / "toko.js").write_text(
        "/* Dibuat otomatis oleh alat/artikel.py dari data/konten/toko.json. Jangan diedit manual. */\n"
        "window.RUMATIKA_TOKO = " + json.dumps({f["kode"]: f"toko/fase-{f['kode'].lower()}/" for f in toko["fase"]}) + ";\n"
        "window.RUMATIKA_IKLAN = " + json.dumps(iklan(toko), ensure_ascii=False) + ";\n",
        encoding="utf-8")
    return [f"{A.SITUS}/toko/"] + [f"{A.SITUS}/toko/fase-{f['kode'].lower()}/" for f in toko["fase"]]
