/*
  RUMATIKA — simpanan progres TKA Bisa! (/tka/smp/), dilayani di /api/kelas/tka/*
  Login tidak wajib. Ada dua cara masuk:
    murid kelas    kode kelas + nomor absen + PIN Mode Kelas (baris k_murid yang sama)
    kode pribadi   kode acak + PIN, tanpa nama, email, atau nomor HP
  t_akun      kode pribadi
  t_progres   isi progres. pemilik = "m:<id k_murid>" atau "a:<id t_akun>"
  t_hitung    pencatat pemakaian: hanya jumlah per hari, tanpa tanda pengenal (lihat catat dan rekapTka)
  Isi progres disaring ketat (saring) supaya hanya angka dan id topik yang tersimpan, bukan teks bebas.
*/
const HARI = 86400000;
const MAKS_PIN = 5;

export const SKEMA_TKA = [
  "CREATE TABLE IF NOT EXISTS t_akun (id TEXT PRIMARY KEY, kode TEXT NOT NULL UNIQUE, garam TEXT NOT NULL, pin TEXT NOT NULL, gagal INTEGER NOT NULL DEFAULT 0, kunci INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL, aktif INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS t_progres (pemilik TEXT PRIMARY KEY, data TEXT NOT NULL, versi INTEGER NOT NULL, waktu INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS t_hitung (hari TEXT NOT NULL, jenis TEXT NOT NULL, barang TEXT NOT NULL, jumlah INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (hari, jenis, barang))"
];
export const hapusTkaKelas = (syarat) => [
  `DELETE FROM t_progres WHERE pemilik IN (SELECT 'm:' || id FROM k_murid WHERE kelas IN (${syarat}))`
];
/* Kode pribadi dihapus setelah 12 bulan tidak dipakai. */
export function bersihkanTka(db) {
  const batas = Date.now() - 365 * HARI;
  return [
    db.prepare("DELETE FROM k_sesi WHERE jenis = 'tka' AND ref IN (SELECT id FROM t_akun WHERE aktif < ?1)").bind(batas),
    db.prepare("DELETE FROM t_progres WHERE pemilik IN (SELECT 'a:' || id FROM t_akun WHERE aktif < ?1)").bind(batas),
    db.prepare("DELETE FROM t_akun WHERE aktif < ?1").bind(batas)
  ];
}

/* ---------- penyaring isi progres ---------- */
const TOPIK = /^(b[1-4]|a[1-5]|g[1-6]|d[1-3])$/;
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const angka = (v, maks) => (typeof v === "number" && v >= 0 && v <= maks ? Math.round(v * 1000) / 1000 : 0);
const jam = (v) => Math.min(Math.floor(angka(v, 1e14)), Date.now() + 60000);
const isian = (v) => (Number.isInteger(v) && v >= 0 && v <= 5 ? v : null);
const jawaban = (a) => Array.from({ length: 30 }, (_, i) => {
  const v = Array.isArray(a) ? a[i] : null;
  return Array.isArray(v) ? v.slice(0, 6).map(isian) : isian(v);
});
export function saring(d) {
  d = obj(d);
  const h = { h: jam(d.h), m: {}, p: {}, u: null };
  for (const [t, v] of Object.entries(obj(d.m))) if (TOPIK.test(t)) h.m[t] = Number.isInteger(obj(v).l) ? { l: Math.min(5, Math.max(0, v.l)) } : {};
  for (const [i, v] of Object.entries(obj(d.p))) {
    if (!/^[0-4]$/.test(i)) continue;
    const x = obj(v);
    h.p[i] = { n: angka(x.n, 100), b: angka(x.b, 100), w: angka(x.w, 4500), t: jam(x.t), i: jam(x.i), a: jawaban(x.a), e: (Array.isArray(x.e) ? x.e : []).filter((t) => TOPIK.test(t)).slice(0, 18) };
  }
  if (d.u && Number.isInteger(d.u.p) && d.u.p >= 0 && d.u.p <= 4) {
    const u = d.u, no = (v) => Number.isInteger(v) && v >= 0 && v < 30;
    h.u = { p: u.p, i: jam(u.i), t: jam(u.t), q: no(u.q) ? u.q : 0, s: angka(u.s, 4500), ...(angka(u.d, Date.now() + 4560000) ? { d: Math.floor(u.d) } : {}), r: [...new Set(Array.isArray(u.r) ? u.r : [])].filter(no), a: jawaban(u.a) };
  }
  return h;
}

/* ---------- pencatat pemakaian ----------
  POST /api/kelas/tka/catat, dikirim tka/smp/app.js baik murid masuk maupun tidak:
    {"jenis":"buka","baru":true}               sekali per sesi browser; baru = perangkat ini belum pernah membuka
    {"jenis":"materi","topik":"b1"}            sekali per sesi untuk tiap topik
    {"jenis":"latihan","topik":"b1","benar":4} latihan 5 soal selesai
    {"jenis":"mulai","paket":0}                simulasi dimulai
    {"jenis":"selesai","paket":0,"benar":18}   simulasi selesai
  "pertama": true = pertama kali di sesi itu, untuk menghitung berapa kunjungan yang sampai ke tahap tersebut. */
const TAMBAH = "INSERT INTO t_hitung (hari, jenis, barang, jumlah) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(hari, jenis, barang) DO UPDATE SET jumlah = jumlah + ?4";
/* Tanggal menurut WIB (UTC+7), mundur n hari. */
const tanggal = (n = 0) => new Date(Date.now() + 7 * 3600000 - n * HARI).toISOString().slice(0, 10);
export function barisCatat(d) {
  d = obj(d);
  const bulat = (v, maks) => Number.isInteger(v) && v >= 0 && v <= maks, topik = typeof d.topik === "string" && TOPIK.test(d.topik), b = [];
  if (d.jenis === "buka") return d.baru === true ? [["buka", "", 1], ["baru", "", 1]] : [["buka", "", 1]];
  if (d.jenis === "materi" && topik) b.push(["materi", d.topik, 1]);
  else if (d.jenis === "latihan" && topik && bulat(d.benar, 5)) b.push(["latihan", d.topik, 1], ["latihan-benar", d.topik, d.benar]);
  else if (d.jenis === "mulai" && bulat(d.paket, 4)) b.push(["mulai", String(d.paket), 1]);
  else if (d.jenis === "selesai" && bulat(d.paket, 4) && bulat(d.benar, 30)) b.push(["selesai", String(d.paket), 1], ["selesai-benar", String(d.paket), d.benar]);
  if (b.length && d.pertama === true) b.push(["sesi", d.jenis, 1]);
  return b;
}
/* Rekap untuk Dasbor Founder: n hari terakhir termasuk hari ini, ditambah jumlah sejak awal. */
export async function rekapTka(db, n) {
  const awal = tanggal(n - 1);
  const [h, r, t, p] = await db.batch([
    db.prepare("SELECT hari, jumlah FROM t_hitung WHERE jenis = 'buka' AND hari >= ?1").bind(awal),
    db.prepare("SELECT jenis, barang, SUM(jumlah) AS jumlah FROM t_hitung WHERE hari >= ?1 GROUP BY jenis, barang").bind(awal),
    db.prepare("SELECT MIN(hari) AS sejak, SUM(CASE WHEN jenis = 'buka' THEN jumlah ELSE 0 END) AS buka, SUM(CASE WHEN jenis = 'selesai' THEN jumlah ELSE 0 END) AS selesai FROM t_hitung"),
    db.prepare("SELECT (SELECT COUNT(*) FROM t_progres WHERE pemilik LIKE 'm:%') AS murid, (SELECT COUNT(DISTINCT m.kelas) FROM t_progres p JOIN k_murid m ON p.pemilik = 'm:' || m.id) AS kelas, (SELECT COUNT(*) FROM t_akun) AS pribadi")
  ]);
  const isi = Object.fromEntries(h.results.map((x) => [x.hari, x.jumlah])), jumlah = {};
  for (const x of r.results) (jumlah[x.jenis] ||= {})[x.barang] = x.jumlah;
  return { harian: Array.from({ length: n }, (_, i) => tanggal(n - 1 - i)).map((x) => ({ hari: x, kunjungan: isi[x] || 0 })), jumlah, total: t.results[0], akun: p.results[0] };
}

/* Ringkasan untuk halaman guru: nilai tiap paket, nilai latihan, dan topik yang masih keliru; tanpa lembar jawaban. */
export async function tkaGuru(db, kelas) {
  const { results } = await db.prepare("SELECT m.id, p.data FROM k_murid m JOIN t_progres p ON p.pemilik = 'm:' || m.id WHERE m.kelas = ?1").bind(kelas).all();
  return results.map((r) => {
    const d = JSON.parse(r.data), p = {};
    for (const i in d.p) p[i] = { n: d.p[i].n, b: d.p[i].b, e: d.p[i].e };
    return { murid: r.id, m: d.m, p };
  });
}

export async function tkaApi(metode, jalur, request, env, alat) {
  const { json, tolak, acak, sidik, isi, teks, bulat, buatSesi, bacaSesi, masukNomor, catatAktif, KATA } = alat;
  const db = env.DB, a = jalur[0];

  const baca = async (pemilik) => {
    const r = await db.prepare("SELECT data, versi FROM t_progres WHERE pemilik = ?1").bind(pemilik).first();
    return { data: r ? JSON.parse(r.data) : null, versi: r ? r.versi : 0 };
  };
  const siapaMurid = (nomor, k) => ({ jenis: "kelas", nomor, kelas: k.nama, kode: k.kode });
  const batasi = async () => {
    const ip = request.headers.get("cf-connecting-ip");
    if (env.BATAS_MASUK && ip && !(await env.BATAS_MASUK.limit({ key: ip })).success) tolak(429, "Terlalu banyak percobaan. Tunggu satu menit, ya.");
  };
  const cekPin = (p) => (/^\d{4}$/.test(String(p || "")) ? String(p) : tolak(400, "PIN harus 4 angka."));

  if (metode === "POST" && a === "catat") {
    const b = barisCatat(await isi(request));
    if (!b.length) tolak(400, "Catatan tidak dikenal.");
    await db.batch(b.map((x) => db.prepare(TAMBAH).bind(tanggal(), ...x)));
    return json({ ok: true });
  }

  if (metode === "POST" && a === "daftar") {
    await batasi();
    const pin = cekPin((await isi(request)).pin);
    for (let i = 0; i < 8; i++) {
      const r = crypto.getRandomValues(new Uint32Array(3)), id = acak(), garam = acak();
      const kode = `${KATA[r[0] % KATA.length]}-${KATA[r[1] % KATA.length]}-${1000 + (r[2] % 9000)}`;
      const h = await db.prepare("INSERT INTO t_akun (id, kode, garam, pin, dibuat, aktif) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT(kode) DO NOTHING").bind(id, kode, garam, await sidik(garam + pin), Date.now()).run();
      if (h.meta.changes) return json({ token: await buatSesi(db, "tka", id, 180 * HARI), siapa: { jenis: "pribadi", kode }, data: null, versi: 0 }, 201);
    }
    tolak(503, "Kode belum berhasil dibuat. Coba lagi.");
  }

  if (metode === "POST" && a === "masuk") {
    await batasi();
    const d = await isi(request), pin = cekPin(d.pin);
    const kode = teks(d.kode, 40).toUpperCase().replace(/\s*-\s*|\s+/g, "-");
    if (/^[A-Z]+-\d{3}$/.test(kode)) {
      const k = await db.prepare("SELECT id, nama, kode, terbuka, garam FROM k_kelas WHERE kode = ?1").bind(kode).first();
      if (!k) tolak(404, "Kode kelas itu tidak ditemukan. Periksa lagi hurufnya.");
      const nomor = bulat(Number(d.nomor), 1, 60) ?? tolak(400, "Nomor absen harus antara 1 dan 60.");
      const m = await masukNomor(db, k, nomor, pin, false);
      await db.batch(await catatAktif(db, k, m));
      return json({ token: await buatSesi(db, "murid", m.id, 180 * HARI), siapa: siapaMurid(nomor, k), ...(await baca("m:" + m.id)) });
    }
    const x = await db.prepare("SELECT * FROM t_akun WHERE kode = ?1").bind(kode).first();
    // pesan yang sama untuk kode dan PIN keliru, supaya kode milik orang lain tidak bisa ditebak-tebak
    const salah = () => tolak(401, "Kode atau PIN tidak cocok. Periksa lagi keduanya.");
    if (!x) salah();
    if (x.kunci > Date.now()) tolak(429, "PIN salah terlalu sering. Coba lagi 10 menit lagi.");
    if (x.pin !== (await sidik(x.garam + pin))) {
      await db.prepare("UPDATE t_akun SET kunci = CASE WHEN gagal + 1 >= ?1 THEN ?2 ELSE 0 END, gagal = CASE WHEN gagal + 1 >= ?1 THEN 0 ELSE gagal + 1 END WHERE id = ?3").bind(MAKS_PIN, Date.now() + 600000, x.id).run();
      salah();
    }
    await db.prepare("UPDATE t_akun SET gagal = 0, aktif = ?1 WHERE id = ?2").bind(Date.now(), x.id).run();
    return json({ token: await buatSesi(db, "tka", x.id, 180 * HARI), siapa: { jenis: "pribadi", kode }, ...(await baca("a:" + x.id)) });
  }

  /* ---------- perlu tanda masuk ---------- */
  const t = (/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get("authorization") || "") || [])[1];
  const s = await bacaSesi(db, t);
  let pemilik, siapa, m = null, akun = null;
  if (s && s.jenis === "murid") {
    m = await db.prepare("SELECT m.id, m.nomor, m.anggota, m.kelas, k.nama, k.kode, k.garam FROM k_murid m JOIN k_kelas k ON k.id = m.kelas WHERE m.id = ?1").bind(s.ref).first();
    if (m && m.anggota) tolak(400, "Progres TKA disimpan per murid, bukan per kelompok. Masuk dengan nomor absenmu.");
    if (m) { pemilik = "m:" + m.id; siapa = siapaMurid(m.nomor, m); }
  } else if (s && s.jenis === "tka") {
    akun = await db.prepare("SELECT id, kode FROM t_akun WHERE id = ?1").bind(s.ref).first();
    if (akun) { pemilik = "a:" + akun.id; siapa = { jenis: "pribadi", kode: akun.kode }; }
  }
  if (!pemilik) tolak(401, "Silakan masuk lagi.");

  /* murid yang sudah masuk di Mode Kelas mendapat tanda masuk sendiri untuk TKA Bisa! */
  if (metode === "POST" && a === "sambung") {
    if (!m) tolak(400, "Masuk ke kelas dulu.");
    return json({ token: await buatSesi(db, "murid", m.id, 180 * HARI), siapa, ...(await baca(pemilik)) });
  }
  if (metode === "GET" && a === "progres") return json({ siapa, ...(await baca(pemilik)) });
  if (metode === "PUT" && a === "progres") {
    const d = await isi(request), kini = Date.now(), versi = bulat(d.versi, 0, 1e9) ?? tolak(400, "Data tidak terbaca.");
    const data = JSON.stringify(saring(d.data));
    const h = versi === 0
      ? await db.prepare("INSERT INTO t_progres (pemilik, data, versi, waktu) VALUES (?1, ?2, 1, ?3) ON CONFLICT(pemilik) DO NOTHING").bind(pemilik, data, kini).run()
      : await db.prepare("UPDATE t_progres SET data = ?1, versi = versi + 1, waktu = ?2 WHERE pemilik = ?3 AND versi = ?4").bind(data, kini, pemilik, versi).run();
    // sudah diubah dari perangkat lain: kirim isi terbaru supaya aplikasi menggabungkannya
    if (!h.meta.changes) return json({ ok: false, beda: true, ...(await baca(pemilik)) });
    await db.batch(m ? await catatAktif(db, { id: m.kelas, garam: m.garam }, m) : [db.prepare("UPDATE t_akun SET aktif = ?1 WHERE id = ?2").bind(kini, akun.id)]);
    return json({ ok: true, versi: versi + 1 });
  }
  if (metode === "POST" && a === "keluar") {
    await db.prepare("DELETE FROM k_sesi WHERE token = ?1").bind(s.token).run();
    return json({ ok: true });
  }
  if (metode === "DELETE" && a === "akun") {
    if (!akun) tolak(400, "Data murid kelas dihapus oleh gurunya.");
    await db.batch([
      db.prepare("DELETE FROM t_progres WHERE pemilik = ?1").bind(pemilik),
      db.prepare("DELETE FROM k_sesi WHERE jenis = 'tka' AND ref = ?1").bind(akun.id),
      db.prepare("DELETE FROM t_akun WHERE id = ?1").bind(akun.id)
    ]);
    return json({ ok: true });
  }
  return tolak(404, "Alamat tidak dikenal.");
}
