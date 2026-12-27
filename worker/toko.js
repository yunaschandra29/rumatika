/*
  RUMATIKA — pencatat Toko
  Menghitung kunjungan halaman Toko dan klik tombol Beli. Hanya jumlah per hari yang disimpan:
  tanpa nama, alamat IP, kuki, atau tanda pengenal pengunjung.

  POST /api/toko  {"jenis": "buka", "dari": "ig"}                    sekali per sesi browser
                  {"jenis": "beli"|"minat", "barang": "...", "pertama": true}
    beli  = tombol yang membuka halaman bayar UTAS
    minat = tombol produk yang tautannya masih kosong (jendela "Segera hadir") atau fase yang belum ada

  Pembayaran terjadi di UTAS, jadi jumlah yang benar-benar terjual hanya ada di sana.
  Rekapnya dibaca Dasbor Founder lewat rekapToko (worker/kelas.js).
*/

const SKEMA = [
  "CREATE TABLE IF NOT EXISTS toko_hitung (hari TEXT NOT NULL, jenis TEXT NOT NULL, barang TEXT NOT NULL, jumlah INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (hari, jenis, barang))",
  "CREATE TABLE IF NOT EXISTS hitungan (kunci TEXT PRIMARY KEY, jumlah INTEGER NOT NULL DEFAULT 0)"
];
const TAMBAH = "INSERT INTO toko_hitung (hari, jenis, barang, jumlah) VALUES (?1, ?2, ?3, 1) ON CONFLICT(hari, jenis, barang) DO UPDATE SET jumlah = jumlah + 1";
export const ASAL = ["mgmp", "wa", "ig", "yt", "fb", "tiktok", "iklan", "google", "situs", "langsung", "lain"];
const LAMA = 30;

let siap = false;
async function pastikanSkema(db) {
  if (siap) return;
  await db.batch(SKEMA.map((s) => db.prepare(s)));
  siap = true;
}

/* Tanggal menurut WIB (UTC+7), mundur n hari. */
const hari = (n = 0) => new Date(Date.now() + 7 * 3600000 - n * 86400000).toISOString().slice(0, 10);

/* Hanya nama produk yang benar-benar ada di Toko yang dihitung (data/toko-produk.json, dibuat alat/toko.py). */
let produk = null, produkWaktu = 0;
async function daftarProduk(env, url) {
  if (produk && Date.now() - produkWaktu < 600000) return produk;
  const r = await env.ASSETS.fetch(new URL("/data/toko-produk.json", url));
  produk = new Set(await r.json());
  produkWaktu = Date.now();
  return produk;
}

const jawab = (ok, status) => new Response(JSON.stringify({ ok }), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export async function catatToko(request, env, url) {
  if (request.method !== "POST" || request.headers.get("origin") !== url.origin) return jawab(false, 400);
  let d;
  try { d = JSON.parse((await request.text()).slice(0, 500)) || {}; } catch (e) { return jawab(false, 400); }
  const baris = [];
  if (d.jenis === "buka") {
    baris.push(["buka", "toko"], ["dari", ASAL.includes(d.dari) ? d.dari : "lain"]);
  } else if ((d.jenis === "beli" || d.jenis === "minat") && (await daftarProduk(env, url)).has(d.barang)) {
    baris.push([d.jenis, d.barang]);
    if (d.pertama === true) baris.push(["sesi-klik", "toko"]);
  } else return jawab(false, 400);
  await pastikanSkema(env.DB);
  await env.DB.batch(baris.map(([j, b]) => env.DB.prepare(TAMBAH).bind(hari(), j, b)));
  return jawab(true, 200);
}

/* 30 hari terakhir, termasuk hari ini. "sejak" = hari pertama pencatat ini mendapat data. */
export async function rekapToko(db) {
  await pastikanSkema(db);
  const awal = hari(LAMA - 1);
  const [k, h, t, s] = await db.batch([
    db.prepare("SELECT substr(kunci, 11) AS hari, jumlah FROM hitungan WHERE kunci >= ?1 AND kunci < 'kunjungan:a'").bind("kunjungan:" + awal),
    db.prepare("SELECT hari, jumlah FROM toko_hitung WHERE hari >= ?1 AND jenis = 'buka'").bind(awal),
    db.prepare("SELECT jenis, barang, SUM(jumlah) AS jumlah FROM toko_hitung WHERE hari >= ?1 GROUP BY jenis, barang").bind(awal),
    db.prepare("SELECT MIN(hari) AS sejak FROM toko_hitung")
  ]);
  const peta = (r) => Object.fromEntries(r.results.map((x) => [x.hari, x.jumlah]));
  const situs = peta(k), toko = peta(h);
  const ambil = (jenis) => t.results.filter((x) => x.jenis === jenis);
  const satu = (jenis) => (ambil(jenis)[0] || { jumlah: 0 }).jumlah;
  const barang = {};
  for (const x of [...ambil("beli"), ...ambil("minat")]) (barang[x.barang] ||= { nama: x.barang, beli: 0, minat: 0 })[x.jenis] = x.jumlah;
  return {
    sejak: s.results[0].sejak,
    harian: Array.from({ length: LAMA }, (_, i) => hari(LAMA - 1 - i)).map((x) => ({ hari: x, situs: situs[x] || 0, toko: toko[x] || 0 })),
    buka: satu("buka"), klik: satu("sesi-klik"),
    barang: Object.values(barang), dari: ambil("dari").map((x) => ({ asal: x.barang, jumlah: x.jumlah }))
  };
}
