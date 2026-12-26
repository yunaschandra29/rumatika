# Aturan proyek Rumatika

Rumatika adalah portal statis (HTML + CSS + JS tanpa build) berisi MPI, gim edukasi, lab maya, dan video tips Matematika Fase A–F. Pemilik: Yunas Chandra Perdana, M.Pd.

## Bahasa dan gaya
- Semua teks di situs memakai Bahasa Indonesia yang baku dan ramah guru.
- Istilah tetap: Ruang Fase (halaman fase), Kamar Belajar (MPI), Kamar Main (Gim), Laboratorium (Lab Maya), Teras Trik (video), Pojok Baca (artikel; alamatnya tetap `/artikel/`), Founder Rumatika (sebutan untuk Yunas Chandra Perdana, M.Pd.; bukan "kreator" dan bukan "Co-Founder").
- Jangan memakai emoji di antarmuka.

## Struktur
- Semua halaman portal ada di `index.html` dan dipilih lewat alamat `#...` (lihat README).
- Sumber daftar karya dan video ada di `data/konten/`: `karya.json`, `teras-trik.json`, dan `umum.json` (kontak dan fase). Karya terbaru ditaruh paling atas.
- `data/katalog.js` dibuat oleh `python alat/katalog.py` dari `data/konten/`; jangan diedit manual. Skrip ini juga memeriksa isian dan memindahkan berkas dari folder `unggah/`.
- Setiap karya baru: folder `karya/fase-<huruf>/<nama-karya>/index.html` + satu entri di `data/konten/karya.json`. Keduanya wajib.
- Penempatan fase mengikuti CP BSKAP 046/H/KR/2025: barisan, deret, bunga, dan peluang kejadian majemuk ada di Fase F, bukan E. Jika folder karya berpindah fase, daftarkan alamat lamanya di `PINDAH_FASE` pada `worker/pindah.js`.
- Karya berupa HTML satu berkas. Aset besar (audio, gambar) dipisah dan dijaga di bawah 25 MiB per berkas.
- Rumatika tidak menyediakan fitur unduh apa pun (keputusan pemilik, Desember 2026): tidak ada tombol "Unduh offline", perangkat ajar (`karya/*/*/perangkat`) tidak ditampilkan dan tidak disajikan (`.assetsignore`), dan karya tidak boleh punya tombol unduh (LKPD, kunci, laporan, log). Cetak dan salin teks tetap boleh. Jangan menambah fitur unduh baru. Satu-satunya pengecualian (keputusan pemilik, 23 Desember 2026): tombol "Unduh Excel" di `/kelas/guru/`, berisi hasil kelas milik guru itu sendiri (`assets/kelas-excel.js`, dibuat di perangkat guru).
- Setiap karya wajib menyimpan progres di perangkat (localStorage) dan memulihkannya saat dibuka lagi, supaya siswa tidak mengulang dari awal: nama/kelas, modul atau level yang tuntas, nilai, dan posisi terakhir. Halaman depan menawarkan "Lanjutkan …" dan "Mulai dari awal" bila ada progres. Karya baru memakai kunci `rumatika:<id-karya>` dan potongan `RSIMPAN` (simpan otomatis tiap 2 detik dan saat halaman ditutup; contoh di `karya/fase-f/brankas-menara-pola/`). Soal acak dipulihkan lewat `RSIMPAN.benih()` agar soalnya sama setelah dimuat ulang. Uji dengan memuat ulang halaman di tengah permainan sebelum commit.
- Logo Rumatika wajib ada di halaman muka dan halaman pengembang setiap karya, dan tidak boleh tampil saat bermain (keputusan pemilik, 24 Desember 2026). Pasang `<script src="/assets/logo-karya.js" data-kiri="3" data-bawah="4" data-tema="alas" defer></script>` di `<head>`; posisi dan tema diatur per karya, keterangannya di awal berkas itu. Halaman pengembang dikenali dari teks "Yunas Chandra Perdana". Titik Temu, Misi Perkemahan, dan Operasi SIGAP memakai `assets/logo-karya.css`.
- Sampul karya: gambar 16:9 di `assets/img/<id>.webp` (lebar 960 px, sekitar 50 KB), dicatat di kolom `sampul`. Karya belum siap tanpa sampul otomatis memakai `segera-hadir.webp`.
- Setiap kali isi `data/konten/` berubah, jalankan `python alat/katalog.py`, `python alat/bagikan.py`, lalu `python alat/artikel.py` sebelum commit. `bagikan.py` membuat `assets/og/` (gambar pratinjau WhatsApp) dan `data/kabar.json` (bahan notifikasi); `artikel.py` membuat `k/<id>/` (halaman profil karya, sekaligus tautan berbagi) dan `fase/<a-f>/` (Ruang Fase) beserta `sitemap.xml`. Jangan mengedit hasilnya secara manual.
- SEO (keputusan pemilik, Desember 2026): `k/<id>/` dan `fase/<x>/` adalah halaman biasa yang bisa dibaca Google, lengkap dengan data terstruktur (LearningResource, BreadcrumbList); tautan berbagi membuka halaman profil dulu, lalu tombol "Mainkan sekarang" membuka `#karya-<id>`. Jangan dikembalikan menjadi halaman pengalihan otomatis. Data terstruktur beranda (situs, organisasi, Founder) ada di blok `OG` yang dibuat `bagikan.py`.
- Toko Rumatika (keputusan pemilik, Desember 2026): `toko/` (semua fase, fase tanpa produk tampil "Segera hadir") dan `toko/fase-<x>/` dibuat `alat/toko.py` (dipanggil `artikel.py`) dari `data/konten/toko.json`, yang bisa diisi dari /admin. Worksheet per kelas dan paketnya ada di `worksheet` dan `paketWorksheet` (tampil di halaman depan Toko dan di halaman fasenya), bundel LKPD gim di `fase[].bundel`. PPT, LKM/LKPD, dan Modul Ajar tidak dijual satuan, hanya lewat Paket Lengkap per kelas (keputusan pemilik, 26 Desember 2026); `bab` hanya daftar isi paket. Buku Guru disembunyikan lewat `tampilBukuGuru: false`. Pembayaran dan pengiriman berkas di UTAS; tombol Beli membuka tautan bayar UTAS, dan tautan yang kosong memunculkan jendela "Segera hadir" dengan tombol WhatsApp. Kartu "Untuk guru" muncul di `k/<id>/` untuk karya yang tercatat di `bab[].karya`, tidak di dalam gim. Sampul buku di `assets/img/toko/`. Tampilan Toko mengikuti gaya landing page UTAS (permintaan pemilik, 26 Desember 2026): pembuka dengan sampul bertumpuk, contoh isi, kartu per kelas, paket di latar biru tua; semua kelas CSS berawalan `.tk`. Hasil (`toko/`, `data/toko.js`, `data/toko-produk.json`) jangan diedit manual. Kunjungan Toko dan klik tombol produk dihitung `assets/toko-catat.js` dan `worker/toko.js` (tabel D1 `toko_hitung`, hanya angka per hari), rekapnya di `/kelas/founder/#toko`; tombol produk baru wajib lewat `tombol_beli` supaya ikut tercatat. Tautan promosi memakai `/toko/?dari=mgmp|wa|ig|yt|fb|tiktok`.
- Alamat situs untuk tautan berbagi diatur di `SITUS` pada `alat/bagikan.py`. Ganti di sana jika memakai domain sendiri, lalu jalankan ulang skripnya.
- Nomor WA dan email Founder hanya diatur di `kontak` pada `data/konten/umum.json`.
- Semua tombol `wa.me/<nomor>` membuka formulir nama dan asal dulu (`assets/wa.js`; permintaan pemilik, 24 Desember 2026), lalu pesan disusun baku lewat `RWA.susun`: salam, Nama, Asal, isi. Tombol baru cukup berupa tautan `https://wa.me/<nomor>?text=...`; halamannya wajib memuat `assets/wa.js`. Isian tidak disimpan di server.
- Artikel ditulis di `tulisan/<slug>.md` (Markdown + kepala tulisan, contoh di `tulisan/_contoh.md`). Setelah menambah atau mengubah artikel, jalankan `python alat/artikel.py`. Skrip ini membuat `artikel/`, `data/artikel.js`, `assets/og/artikel-*.jpg`, `sitemap.xml`, `robots.txt`, dan `ads.txt`; jangan mengedit hasilnya secara manual.
- Artikel adalah halaman HTML biasa (bukan alamat `#`) agar terbaca Google dan AdSense. Iklan AdSense hanya dipasang di halaman artikel, diatur lewat `ADSENSE` di `alat/artikel.py`.
- Rumus artikel dirender KaTeX dari `assets/vendor/katex/` (disimpan sendiri, tanpa CDN).

## Halaman admin
- `/admin/` adalah Sveltia CMS (`admin/index.html`, pengaturan isian di `admin/config.yml`). Pemilik masuk dengan token GitHub dan setiap simpan langsung menjadi commit ke `main`.
- Unggahan dari admin masuk ke `unggah/`. `alat/katalog.py` memindahkannya: berkas karya (.html atau .zip berisi index.html) ke `karya/fase-x/<id>/`, sampul ke `assets/img/<id>.webp` (16:9, lebar 960), perangkat ajar ke `karya/fase-x/<id>/perangkat/`, lalu mengisi `url`, `ukuran`, dan `format`.
- GitHub Action `.github/workflows/olah-konten.yml` menjalankan `katalog.py`, `bagikan.py`, `artikel.py`, dan `progres.py` setiap ada perubahan di `data/konten/`, `tulisan/`, `unggah/`, atau `alat/`, lalu meng-commit hasilnya. Action juga berjalan tiap 00.05 WIB untuk artikel terjadwal.
- Jika menambah kolom baru di katalog, tambahkan juga di `admin/config.yml` dan di `alat/katalog.py`.
- Kepala tulisan artikel dibaca sebagai YAML (admin menulis nilai bertanda kutip jika perlu).

## Tampilan
- Warna hanya lewat token di bagian atas `assets/site.css`; setiap token punya nilai terang dan gelap.
- Nuansa biru: biru utama, biru tua, biru muda; kuning stabilo hanya untuk sorotan kecil.
- Huruf: Bricolage Grotesque (judul), Lexend (teks), IBM Plex Mono (label & angka).
- Setiap perubahan dicek di lebar HP (±400 px) dan lebar proyektor (1280 × 720).
- Urutan pembuka beranda: intro, sambutan Founder (sekali per pengunjung), lalu tur singkat 6 slide (`#tur`, diatur di `assets/site.js`) lewat tombol "Mulai Jelajahi". Tur bisa dibuka lagi dari tombol mana pun yang diberi atribut `data-buka-tur`. Jika nama tombol atau fitur berubah, perbarui juga isi slidenya. Panduan memakai Mode Kelas ada di `#panduan-kelas` pada halaman Panduan Guru; sesuaikan bila langkah atau nama tombol di `/kelas/guru/` berubah.

## Rilis
- Situs (https://rumatika.id; alamat lama https://rumatika.yunaschandra29.workers.dev tetap aktif) dirilis otomatis oleh Cloudflare Workers setiap kali ada push ke cabang `main`.
- Perubahan besar dikerjakan di cabang terpisah dulu dan dicek di pratinjau lokal sebelum digabung ke `main`.
- Berkas kerja yang tidak boleh tampil di situs didaftarkan di `.assetsignore`.
- `wrangler.jsonc` mengatur Worker dan database D1 `rumatika-statistik`; `worker/index.js` hanya menangani alamat `/api/*`, sisanya berkas statis.
- Perubahan pada `worker/` atau `wrangler.jsonc` diuji dulu dengan `npx wrangler dev` sebelum digabung.

## Aplikasi dan notifikasi
- Rumatika bisa dipasang sebagai aplikasi (PWA): `manifest.webmanifest`, `sw.js` (di akar situs, jangan dipindah), dan `assets/aplikasi.js` yang mengatur blok `#aplikasi` di beranda.
- `sw.js` sengaja tidak menyimpan cache halaman; tugasnya hanya menampilkan notifikasi.
- Notifikasi dikirim otomatis oleh `worker/kabar.js`: Cron Trigger tiap 10 menit membaca `data/kabar.json` dan `data/artikel.js`, lalu mengirim kabar untuk karya yang baru siap (`url` terisi), video berstatus `tayang`, dan artikel baru. Tidak perlu langkah tambahan selain menjalankan skrip seperti biasa dan push.
- Langganan dan kunci VAPID tersimpan di D1 (tabel `langganan` dan `pengaturan`). Jangan mengganti kunci VAPID; semua pelanggan akan berhenti menerima notifikasi.
- Domain resmi sejak Desember 2026: `rumatika.id` (dibeli di Hostinger, DNS di Cloudflare, dipasang sebagai Custom Domain di `wrangler.jsonc`). Progres siswa (localStorage), aplikasi terpasang, dan langganan notifikasi terikat pada alamat; pengguna lama di alamat workers.dev perlu memasang ulang aplikasi dan menyalakan ulang notifikasi di rumatika.id. `SITUS` ada di `alat/bagikan.py` dan `worker/kabar.js`.
- Alamat lama workers.dev dan www.rumatika.id dialihkan ke rumatika.id oleh `worker/pindah.js` (`run_worker_first: true` di `wrangler.jsonc`). Halaman di alamat lama membawa isi localStorage ke `pindah/index.html` di rumatika.id (tanpa menimpa progres yang sudah ada; hanya diterima dari alamat lama). `/api/*` dan `/sw.js` di alamat lama tetap dilayani. Jangan hapus `pindah/`.

## Mode Kelas
- Guru masuk dengan Google di `/kelas/guru/`, murid masuk dengan kode kelas + nomor absen + PIN di `/kelas/`, rekap pemakai di `/kelas/founder/`. Server ada di `worker/kelas.js` (tabel D1 berawalan `k_`), tampilan di `assets/kelas-*.js` dan `assets/kelas.css`.
- Jangan pernah meminta atau menyimpan nama, NISN, email, atau nomor HP murid. Setiap data baru yang disimpan wajib dicantumkan juga di `privasi/index.html`.
- Setiap alamat API guru wajib memeriksa kepemilikan lewat `kelasMilik` atau `muridMilik`.
- `GOOGLE_CLIENT_ID` ada di `wrangler.jsonc`. `FOUNDER_EMAIL` dipasang pemilik sebagai Secret di dasbor Cloudflare; jangan ditulis di repo ini karena repo bersifat publik.
- Setiap karya baru wajib masuk Mode Kelas: entri di `data/kelas.json` (`misi` = nama bagian, `kunci` = nama localStorage progresnya, yang utama paling depan) dan pembaca progres di `assets/kelas-baca.js`. Karya tanpa progres yang bisa dibaca memakai `"manual": true` (murid menandai selesai sendiri).
- Dukungan lengkap (kekeliruan umum, saran, tes awal dan akhir) memerlukan: kolom `keliru` dan `saran` di `data/kelas.json`, soal di `worker/kelas-soal.js`, dan panggilan `RKELAS.mulai/salah/lapor` dari karya (contoh: `karya/fase-d/titik-temu/`). Karya seperti ini tidak memakai `kelas-baca.js`.
- Jika bentuk simpanan sebuah karya berubah, perbarui pembacanya di `assets/kelas-baca.js`.
- Mode kelompok: satu gawai per kelompok, disimpan sebagai baris `k_murid` bernomor 101 ke atas dengan kolom `anggota`. Peran anggota bergilir tiap misi (`peran` di `assets/kelas-murid.js`), dipicu `RKELAS.mulai`. Guru bisa menjeda semua gawai.
- Balap Kelas (gim pembuka, tampilannya memakai standar gim Rumatika: sampul, pemuatan, menu, panduan, tentang, podium, panggung 16:9 berukuran em; musik di `assets/audio/`; nama kerja di kode "balon"; tab "Pembuka" di halaman guru): server `worker/balon.js`, bank soal `worker/balon-soal-sd.js`, `worker/balon-soal.js` (SMP), dan `worker/balon-soal-sma.js` (56 bab Kelas IV–XII x 5 pembuat soal berangka acak; nomor bab `<kelas>-<urut>`; bab yang judulnya memuat "Tingkat Lanjut" tidak ikut di Campuran), tampilan `assets/kelas-balon.js`. Tiap pilihan keliru wajib punya keterangan kekeliruannya, dan keempat pilihan wajib berbeda. Kecepatan menjawab sengaja tidak dinilai; nilainya dari benar/keliru dan yakin/ragu (`POIN`). Kunci hanya dikirim ke gawai murid setelah soal ditutup. Guru memilih mode kelompok atau mandiri setiap kali main (`k_balon.mode`, tidak mengubah "Cara bermain" kelas; gawai yang cara masuknya berbeda diminta masuk ulang) dan arena karung, mobil, atau balon. Layar kelas hanya memuat soal dan laju balapan (permintaan pemilik); kekeliruan dilihat lewat "Lihat kekeliruan" sesudahnya. Lebih dari 12 peserta: hanya 10 terdepan yang tampil, supaya yang tertinggal tidak dipermalukan.
- Mode Kelas gratis dan tidak memuat promosi Toko.
- TKA Bisa! (`/tka/smp/`, menu utama "TKA Bisa!"): aplikasi latihan dan simulasi TKA Matematika SMP/MTs, gratis. Soal dan materi di `data.js` (dibangun dari luar repo), tampilan `app.js`, akun dan sinkronisasi `akun.js`, server `worker/tka.js` di `/api/kelas/tka/*`. Login tidak wajib: kode kelas + nomor absen + PIN (baris `k_murid` yang sama), atau kode pribadi + PIN (`t_akun`). Isi progres disaring `saring()`; jika bentuk simpanan di `app.js` berubah, ubah juga penyaring itu dan `gabung()` di `akun.js`. Guru melihat ringkasannya di tab "TKA". Pemakaiannya dihitung `catat()` di `app.js` (kunjungan, topik dibuka, latihan dan simulasi) ke tabel `t_hitung`, hanya angka per hari; rekapnya di `/kelas/founder/#tka` (`rekapTka`). Perangkat yang pernah membuka Dasbor Founder tidak ikut dihitung.
- `/kelas/` membuka gerbang dua pintu (guru atau murid); `/kelas/#murid` langsung ke isian kode, dan `/kelas/#KODE-123` (dari QR) langsung ke kelasnya. Gambar pintu dan papan masuk dipakai bersama lewat `RK.pintu` dan `RK.ruang` di `assets/kelas-umum.js`.
- Menu "Kelas" dan blok `#mode-kelas` di beranda bertanda "Uji coba" (keputusan pemilik, 23 Desember 2026). Tandanya ada di bagian akhir `assets/site.css` (`::after` pada menu) dan `.tanda-uji` di `index.html`; hapus keduanya bila masa uji selesai.
- Menu utama (`nav.menu`) juga ditulis langsung di `kelas/`, `kelas/guru/`, `kelas/founder/`, dan `privasi/`; bila menu di `index.html` berubah, samakan di keempatnya.
- `data/wilayah/` berasal dari idn-area-data 4.0.1 (ODbL); keterangan sumbernya jangan dihapus.

## Dasbor progres (wajib setiap push)
- Rekap progres per fase ada di dasbor claude.ai "Progres Rumatika": https://claude.ai/artifact/5VDCku5v3tcXuLK2wY4u8c
- Karya yang sudah dibuat atau direncanakan tetapi belum masuk katalog dicatat di `alat/rencana.json`. Hapus entrinya begitu karya itu masuk `data/konten/karya.json`; isi `judulAsli` jika kartu katalog masih memakai nama sementara.
- Konten yang masuk lewat `/admin` sudah dihitung ulang di `alat/progres.json` oleh GitHub Action, tetapi dasbor claude.ai hanya bisa diperbarui dari chat. Setiap mulai bekerja di repo ini, jika `alat/progres.json` di `main` lebih baru daripada data dasbor, lakukan langkah 2–4 di bawah.
- Setiap kali push ke `main` (karya baru, video baru, atau perubahan katalog/rencana), lakukan juga:
  1. `python alat/progres.py` (menulis `alat/progres.json`; butuh Node.js) dan ikutkan hasilnya di commit.
  2. Unggah `alat/progres.json` sebagai aset ke dasbor di atas (Artifact `publish` dengan `url` dasbor, `file_path`, `asset: true`).
  3. Baca dokumen `datasets/karya` di dasbor, lalu `update` kolom `source.url` (alamat `/_blob/...` dari hasil unggah), `source.name`, `updated {at, by}`, dan `edit {via: "claude", at}`. Halaman dasbor (`files/index.html`) tidak perlu diubah.
  4. Sebutkan ke pemilik bahwa dasbor progres sudah diperbarui.
