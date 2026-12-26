/*
  RUMATIKA — Mode Kelas
  Guru masuk dengan Google, membuat kelas berkode, memberi tugas, dan melihat hasil per misi.
  Murid masuk dengan kode kelas + nomor absen + PIN; nama, NISN, dan email murid tidak pernah diminta.

  Mode kelompok (k_kelas.mode = 'kelompok'): satu gawai dipakai satu kelompok. Kelompok disimpan sebagai
  baris k_murid dengan nomor 101, 102, ... (kelompok 1, 2, ...) dan daftar nomor absen di kolom anggota.
  Kolom hadir = anggota yang ikut hari itu; k_hasil.oleh = anggota yang ikut saat misi dituntaskan.

  Yang disimpan di D1 (tabel k_*):
    k_guru   identitas Google dan biodata, dibuat hanya setelah guru menyetujui Kebijakan Privasi
    k_sesi   sidik (SHA-256) token sesi, bukan tokennya
    k_kelas, k_tugas, k_murid, k_hasil, k_tes
    k_balon, k_balon_jawab   gim pembuka Balap Kelas, lihat worker/balon.js
    t_akun, t_progres        progres TKA Bisa!, lihat worker/tka.js
    k_aktif  bulan + sidik murid, tanpa identitas; dipakai untuk hitungan pemakai dan tetap ada
             setelah kelas dihapus (garam sidiknya ikut terhapus bersama kelas)

  Aturan penting:
  - Setiap permintaan guru hanya boleh menyentuh kelas miliknya (lihat kelasMilik dan muridMilik).
  - Permintaan yang mengubah data wajib datang dari situs sendiri (Origin diperiksa).
  - Dasbor Founder hanya untuk email di Secret FOUNDER_EMAIL (dipasang di dasbor Cloudflare).
*/
import KELAS from "../data/kelas.json";
import { SOAL } from "./kelas-soal.js";
import { rekapToko } from "./toko.js";
import { SKEMA_BALON, balonAktif, balonUntuk, balonGuru, balonMurid, hapusBalonKelas } from "./balon.js";
import { SKEMA_TKA, hapusTkaKelas, bersihkanTka, tkaGuru, rekapTka, tkaApi } from "./tka.js";

const KARYA = new Map(KELAS.karya.map((k) => [k.id, k]));
const VERSI_PRIVASI = "2026-12-26";
const USIA = ["Di bawah 25", "25–34", "35–44", "45–54", "55 ke atas"];
const JENJANG = ["SD", "SMP", "SMA/SMK"];
const KATA = ["TENDA", "POLA", "SUDUT", "KOMPAS", "BINTANG", "JEJAK", "LAYAR", "PETA", "RAKIT", "MENARA", "LENTERA", "PERAHU", "KINCIR", "GARIS", "KUBUS", "BALOK", "PRISMA", "LIMAS", "GRAFIK", "TITIK", "BUSUR", "SKALA", "RASIO", "PELITA", "SAMPAN", "TANGGA", "JEMBATAN", "PASAR", "TAMAN", "BUKIT", "SUNGAI", "PANTAI", "AWAN", "HUJAN", "PELANGI", "MATAHARI", "BULAN", "KOMET", "ROKET", "ORBIT"];
const HARI = 86400000;
const MAKS_PIN = 5;
const MAKS_ABSEN = 60, MAKS_KELOMPOK = 20, KELOMPOK = 100;
const MODE = ["sendiri", "kelompok"];

const SKEMA = [
  "CREATE TABLE IF NOT EXISTS k_guru (id TEXT PRIMARY KEY, sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, nama TEXT NOT NULL, usia TEXT NOT NULL, unit TEXT NOT NULL, jenjang TEXT NOT NULL, prov TEXT NOT NULL, kab TEXT NOT NULL, kec TEXT NOT NULL, setuju TEXT NOT NULL, dibuat INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS k_sesi (token TEXT PRIMARY KEY, jenis TEXT NOT NULL, ref TEXT NOT NULL, data TEXT, habis INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS k_sesi_ref ON k_sesi (ref)",
  "CREATE TABLE IF NOT EXISTS k_kelas (id TEXT PRIMARY KEY, guru TEXT NOT NULL, nama TEXT NOT NULL, kode TEXT NOT NULL UNIQUE, terbuka INTEGER NOT NULL DEFAULT 1, mode TEXT NOT NULL DEFAULT 'sendiri', jeda INTEGER NOT NULL DEFAULT 0, garam TEXT NOT NULL, dibuat INTEGER NOT NULL, aktif INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS k_kelas_guru ON k_kelas (guru)",
  "CREATE TABLE IF NOT EXISTS k_tugas (kelas TEXT NOT NULL, karya TEXT NOT NULL, tes INTEGER NOT NULL DEFAULT 0, dibuat INTEGER NOT NULL, PRIMARY KEY (kelas, karya))",
  "CREATE TABLE IF NOT EXISTS k_murid (id TEXT PRIMARY KEY, kelas TEXT NOT NULL, nomor INTEGER NOT NULL, garam TEXT NOT NULL, pin TEXT, gagal INTEGER NOT NULL DEFAULT 0, kunci INTEGER NOT NULL DEFAULT 0, pesan TEXT, anggota TEXT, hadir TEXT, hadirTanggal TEXT, dibuat INTEGER NOT NULL, UNIQUE (kelas, nomor))",
  "CREATE TABLE IF NOT EXISTS k_hasil (murid TEXT NOT NULL, karya TEXT NOT NULL, misi INTEGER NOT NULL, selesai INTEGER NOT NULL DEFAULT 0, awal INTEGER, keliru INTEGER, bintang INTEGER, dibantu INTEGER NOT NULL DEFAULT 0, kali INTEGER NOT NULL DEFAULT 0, catatan TEXT, oleh TEXT, waktu INTEGER NOT NULL, PRIMARY KEY (murid, karya, misi))",
  "CREATE TABLE IF NOT EXISTS k_tes (murid TEXT NOT NULL, karya TEXT NOT NULL, jenis TEXT NOT NULL, jawaban TEXT NOT NULL, skor INTEGER NOT NULL, waktu INTEGER NOT NULL, PRIMARY KEY (murid, karya, jenis))",
  "CREATE TABLE IF NOT EXISTS k_aktif (bulan TEXT NOT NULL, murid TEXT NOT NULL, kelas TEXT NOT NULL, PRIMARY KEY (bulan, murid))",
  ...SKEMA_BALON,
  ...SKEMA_TKA
];

let siap = false;
async function pastikanSkema(db) {
  if (siap) return;
  await db.batch(SKEMA.map((s) => db.prepare(s)));
  siap = true;
}

/* ---------- alat bantu ---------- */
class Galat extends Error {
  constructor(status, pesan) { super(pesan); this.status = status; }
}
const tolak = (status, pesan) => { throw new Galat(status, pesan); };

function json(data, status = 200, kepala = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...kepala }
  });
}
const heks = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const acak = (n = 16) => heks(crypto.getRandomValues(new Uint8Array(n)));
const sidik = async (s) => heks(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const hariIni = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const teks = (v, maks) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);
const bulat = (v, min, maks) => (Number.isInteger(v) && v >= min && v <= maks ? v : null);
const daftar = (t) => (t ? JSON.parse(t) : null);
/* daftar nomor absen yang sah, urut dan tanpa kembar */
const nomorAbsen = (a) => [...new Set((Array.isArray(a) ? a : []).map((x) => bulat(x, 1, MAKS_ABSEN)))].filter(Boolean).sort((x, y) => x - y);

async function isi(request) {
  const t = await request.text();
  if (t.length > 20000) tolak(413, "Data terlalu besar.");
  try {
    const d = JSON.parse(t || "{}");
    if (d && typeof d === "object" && !Array.isArray(d)) return d;
  } catch (e) { /* ditolak di bawah */ }
  return tolak(400, "Data tidak terbaca.");
}

/* ---------- login Google: memeriksa ID token ---------- */
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
let sertifikat = null, sertifikatWaktu = 0;
async function kunciGoogle(env, kid) {
  const ambil = async () => {
    const r = await fetch(env.GOOGLE_CERTS || "https://www.googleapis.com/oauth2/v3/certs");
    if (!r.ok) tolak(503, "Google sedang tidak bisa dihubungi. Coba lagi sebentar.");
    sertifikat = (await r.json()).keys;
    sertifikatWaktu = Date.now();
  };
  if (!sertifikat || Date.now() - sertifikatWaktu > 3600000) await ambil();
  let k = sertifikat.find((x) => x.kid === kid);
  if (!k && Date.now() - sertifikatWaktu > 60000) { await ambil(); k = sertifikat.find((x) => x.kid === kid); }
  return k;
}
async function periksaGoogle(env, token) {
  const gagal = () => tolak(401, "Login Google tidak bisa diverifikasi. Coba masuk lagi.");
  const b = String(token || "").split(".");
  if (b.length !== 3) gagal();
  let kepala, badan, ttd;
  try {
    const baca = (s) => JSON.parse(new TextDecoder().decode(b64(s)));
    kepala = baca(b[0]); badan = baca(b[1]); ttd = b64(b[2]);
  } catch (e) { gagal(); }
  if (kepala.alg !== "RS256") gagal();
  const jwk = await kunciGoogle(env, kepala.kid);
  if (!jwk) gagal();
  const kunci = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const sah = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kunci, ttd, new TextEncoder().encode(b[0] + "." + b[1]));
  const kini = Date.now() / 1000;
  if (!sah || badan.aud !== env.GOOGLE_CLIENT_ID ||
      !["https://accounts.google.com", "accounts.google.com"].includes(badan.iss) ||
      !(badan.exp > kini - 30) || !(badan.iat < kini + 300) ||
      badan.email_verified !== true || !badan.sub || !badan.email) gagal();
  return { sub: String(badan.sub), email: String(badan.email).toLowerCase(), nama: teks(badan.name, 60) };
}

/* ---------- sesi ---------- */
const NAMA_KUKI = "rk_guru";
async function buatSesi(db, jenis, ref, umur, data = null) {
  const token = acak(32);
  await db.prepare("INSERT INTO k_sesi (token, jenis, ref, data, habis) VALUES (?1, ?2, ?3, ?4, ?5)")
    .bind(await sidik(token), jenis, ref, data ? JSON.stringify(data) : null, Date.now() + umur).run();
  return token;
}
async function bacaSesi(db, token) {
  if (!/^[0-9a-f]{64}$/.test(token || "")) return null;
  return db.prepare("SELECT token, jenis, ref, data FROM k_sesi WHERE token = ?1 AND habis > ?2").bind(await sidik(token), Date.now()).first();
}
const kukiGuru = (r) => (/(?:^|;\s*)rk_guru=([0-9a-f]{64})/.exec(r.headers.get("cookie") || "") || [])[1];
const setKuki = (url, token, detik) =>
  ({ "set-cookie": `${NAMA_KUKI}=${token}; Path=/api/kelas; Max-Age=${detik}; HttpOnly; SameSite=Strict${url.protocol === "https:" ? "; Secure" : ""}` });

async function guruMasuk(request, env) {
  const s = await bacaSesi(env.DB, kukiGuru(request));
  if (!s || s.jenis !== "guru") tolak(401, "Silakan masuk dulu.");
  const g = await env.DB.prepare("SELECT * FROM k_guru WHERE id = ?1").bind(s.ref).first();
  return g || tolak(401, "Silakan masuk dulu.");
}
async function muridMasuk(request, env) {
  const t = (/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get("authorization") || "") || [])[1];
  const s = await bacaSesi(env.DB, t);
  if (!s || s.jenis !== "murid") tolak(401, "Masuk ke kelas dulu.");
  const m = await env.DB.prepare("SELECT m.id, m.nomor, m.pesan, m.kelas, m.anggota, m.hadir, m.hadirTanggal, k.nama, k.kode, k.mode, k.jeda, k.garam FROM k_murid m JOIN k_kelas k ON k.id = m.kelas WHERE m.id = ?1").bind(s.ref).first();
  if (!m) tolak(401, "Kelas ini sudah tidak ada.");
  m.sesi = s.token;
  return m;
}
const founder = (env, g) => !!env.FOUNDER_EMAIL && g.email === env.FOUNDER_EMAIL.toLowerCase();
const profil = (env, g) => ({ nama: g.nama, email: g.email, usia: g.usia, unit: g.unit, jenjang: g.jenjang, prov: g.prov, kab: g.kab, kec: g.kec, founder: founder(env, g) });

async function kelasMilik(db, guru, id) {
  return (await db.prepare("SELECT * FROM k_kelas WHERE id = ?1 AND guru = ?2").bind(String(id), guru.id).first()) || tolak(404, "Kelas tidak ditemukan.");
}
async function muridMilik(db, guru, id) {
  return (await db.prepare("SELECT m.id, m.nomor, m.kelas FROM k_murid m JOIN k_kelas k ON k.id = m.kelas WHERE m.id = ?1 AND k.guru = ?2").bind(String(id), guru.id).first()) || tolak(404, "Murid tidak ditemukan.");
}

/* ---------- penghapusan ---------- */
const HAPUS_ISI = (syarat) => [
  ...hapusBalonKelas(syarat),
  ...hapusTkaKelas(syarat),
  `DELETE FROM k_sesi WHERE jenis = 'murid' AND ref IN (SELECT id FROM k_murid WHERE kelas IN (${syarat}))`,
  `DELETE FROM k_hasil WHERE murid IN (SELECT id FROM k_murid WHERE kelas IN (${syarat}))`,
  `DELETE FROM k_tes WHERE murid IN (SELECT id FROM k_murid WHERE kelas IN (${syarat}))`,
  `DELETE FROM k_murid WHERE kelas IN (${syarat})`,
  `DELETE FROM k_tugas WHERE kelas IN (${syarat})`,
  `DELETE FROM k_kelas WHERE id IN (${syarat})`
];
const hapusKelas = (db, syarat, nilai) => HAPUS_ISI(syarat).map((s) => db.prepare(s).bind(nilai));

/* Dipanggil dari Cron Trigger: sesi kedaluwarsa dan kelas yang tidak aktif 12 bulan. */
export async function bersihkanKelas(env) {
  await pastikanSkema(env.DB);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM k_sesi WHERE habis < ?1").bind(Date.now()),
    ...bersihkanTka(env.DB),
    ...hapusKelas(env.DB, "SELECT id FROM k_kelas WHERE aktif < ?1", Date.now() - 365 * HARI)
  ]);
}

/* ---------- biodata ---------- */
async function cekBiodata(d, env, url) {
  const g = { nama: teks(d.nama, 60), usia: teks(d.usia, 20), unit: teks(d.unit, 80), jenjang: teks(d.jenjang, 20), prov: teks(d.prov, 60), kab: teks(d.kab, 60), kec: teks(d.kec, 60) };
  if (!g.nama || !g.unit) tolak(400, "Nama lengkap dan unit kerja wajib diisi.");
  if (!USIA.includes(g.usia)) tolak(400, "Pilih rentang usia.");
  if (!JENJANG.includes(g.jenjang)) tolak(400, "Pilih jenjang.");
  const aset = async (n) => (await env.ASSETS.fetch(new URL("/data/wilayah/" + n + ".json", url))).json();
  const p = (await aset("provinsi")).provinsi.find((x) => x[1] === g.prov);
  if (!p) tolak(400, "Pilih provinsi.");
  const w = await aset(p[0]);
  if (!Object.hasOwn(w, g.kab)) tolak(400, "Pilih kabupaten atau kota.");
  if (!w[g.kab].includes(g.kec)) tolak(400, "Pilih kecamatan.");
  return g;
}

/* m: { nomor, anggota?, hadir? }. Tiap murid dihitung sekali per bulan, baik bermain sendiri maupun berkelompok. */
async function catatAktif(db, k, m) {
  const nomor = daftar(m.hadir) || daftar(m.anggota) || [m.nomor];
  const s = await Promise.all(nomor.map((n) => sidik(k.garam + ":" + n)));
  return [
    db.prepare("INSERT OR IGNORE INTO k_aktif (bulan, murid, kelas) SELECT ?1, value, ?2 FROM json_each(?3)").bind(hariIni().slice(0, 7), k.id, JSON.stringify(s.map((x) => x.slice(0, 32)))),
    db.prepare("UPDATE k_kelas SET aktif = ?1 WHERE id = ?2").bind(Date.now(), k.id)
  ];
}
const semua = async (p) => (await p.all()).results;

/* ---------- alamat ---------- */
async function guruApi(metode, jalur, request, env, url) {
  const db = env.DB;
  const [a, id, b, c] = jalur;

  if (metode === "GET" && a === "awal") {
    const s = await bacaSesi(db, kukiGuru(request));
    const dasar = { clientId: env.GOOGLE_CLIENT_ID };
    if (s && s.jenis === "calon") { const d = JSON.parse(s.data); return json({ ...dasar, calon: { nama: d.nama, email: d.email } }); }
    if (s && s.jenis === "guru") {
      const g = await db.prepare("SELECT * FROM k_guru WHERE id = ?1").bind(s.ref).first();
      if (g) return json({ ...dasar, guru: profil(env, g) });
    }
    return json(dasar);
  }

  if (metode === "POST" && a === "masuk") {
    const orang = await periksaGoogle(env, (await isi(request)).credential);
    const g = await db.prepare("SELECT * FROM k_guru WHERE sub = ?1").bind(orang.sub).first();
    if (g) {
      if (g.email !== orang.email) { await db.prepare("UPDATE k_guru SET email = ?1 WHERE id = ?2").bind(orang.email, g.id).run(); g.email = orang.email; }
      return json({ guru: profil(env, g) }, 200, setKuki(url, await buatSesi(db, "guru", g.id, 30 * HARI), 30 * 86400));
    }
    return json({ calon: { nama: orang.nama, email: orang.email } }, 200, setKuki(url, await buatSesi(db, "calon", orang.sub, HARI / 24, orang), 3600));
  }

  if (metode === "POST" && a === "keluar") {
    const t = kukiGuru(request);
    if (t) await db.prepare("DELETE FROM k_sesi WHERE token = ?1").bind(await sidik(t)).run();
    return json({ ok: true }, 200, setKuki(url, "", 0));
  }

  if (metode === "PUT" && a === "biodata") {
    const d = await isi(request);
    const s = await bacaSesi(db, kukiGuru(request));
    if (!s || s.jenis === "murid") tolak(401, "Waktu masuk sudah habis. Silakan masuk lagi.");
    const g = await cekBiodata(d, env, url);
    if (s.jenis === "guru") {
      await db.prepare("UPDATE k_guru SET nama = ?1, usia = ?2, unit = ?3, jenjang = ?4, prov = ?5, kab = ?6, kec = ?7 WHERE id = ?8")
        .bind(g.nama, g.usia, g.unit, g.jenjang, g.prov, g.kab, g.kec, s.ref).run();
      return json({ guru: profil(env, await guruMasuk(request, env)) });
    }
    if (d.setuju !== true) tolak(400, "Kebijakan Privasi perlu disetujui dulu.");
    const o = JSON.parse(s.data);
    await db.prepare("INSERT INTO k_guru (id, sub, email, nama, usia, unit, jenjang, prov, kab, kec, setuju, dibuat) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12) ON CONFLICT(sub) DO NOTHING")
      .bind(acak(), o.sub, o.email, g.nama, g.usia, g.unit, g.jenjang, g.prov, g.kab, g.kec, VERSI_PRIVASI + " " + new Date().toISOString(), Date.now()).run();
    const baru = await db.prepare("SELECT * FROM k_guru WHERE sub = ?1").bind(o.sub).first();
    await db.prepare("DELETE FROM k_sesi WHERE token = ?1").bind(s.token).run();
    return json({ guru: profil(env, baru) }, 200, setKuki(url, await buatSesi(db, "guru", baru.id, 30 * HARI), 30 * 86400));
  }

  const g = await guruMasuk(request, env);

  if (metode === "DELETE" && a === "akun") {
    await db.batch([
      ...hapusKelas(db, "SELECT id FROM k_kelas WHERE guru = ?1", g.id),
      db.prepare("DELETE FROM k_sesi WHERE ref = ?1 OR ref = ?2").bind(g.id, g.sub),
      db.prepare("DELETE FROM k_guru WHERE id = ?1").bind(g.id)
    ]);
    return json({ ok: true }, 200, setKuki(url, "", 0));
  }

  if (a === "founder" && metode === "GET") {
    if (!founder(env, g)) tolak(403, "Halaman ini khusus Founder.");
    if (id === "tka") return json(await rekapTka(db, [7, 30, 90].includes(Number(b)) ? Number(b) : 30));
    if (id === "toko") return json(await rekapToko(db));
    const [guru, tugas, bulan, total, misi, tes] = await Promise.all([
      semua(db.prepare("SELECT g.id, g.nama, g.unit, g.jenjang, g.usia, g.prov, g.kab, g.kec, g.dibuat, (SELECT COUNT(*) FROM k_kelas k WHERE k.guru = g.id) AS kelas, (SELECT COUNT(*) FROM (SELECT m.kelas, m.nomor AS n FROM k_murid m JOIN k_kelas k ON k.id = m.kelas WHERE k.guru = g.id AND m.anggota IS NULL UNION SELECT m.kelas, j.value FROM k_murid m JOIN k_kelas k ON k.id = m.kelas, json_each(m.anggota) j WHERE k.guru = g.id AND m.pin IS NOT NULL)) AS murid FROM k_guru g ORDER BY g.dibuat DESC")),
      semua(db.prepare("SELECT DISTINCT k.guru, t.karya FROM k_tugas t JOIN k_kelas k ON k.id = t.kelas")),
      semua(db.prepare("SELECT bulan, COUNT(*) AS murid FROM k_aktif GROUP BY bulan ORDER BY bulan DESC LIMIT 12")),
      db.prepare("SELECT COUNT(DISTINCT murid) AS murid, COUNT(DISTINCT kelas) AS kelas FROM k_aktif").first(),
      semua(db.prepare("SELECT karya, misi, COUNT(*) AS selesai, SUM(CASE WHEN bintang = 1 OR dibantu = 1 THEN 1 ELSE 0 END) AS sulit FROM k_hasil WHERE selesai = 1 GROUP BY karya, misi")),
      semua(db.prepare("SELECT a.karya, COUNT(*) AS murid, AVG(a.skor) AS awal, AVG(b.skor) AS akhir FROM k_tes a JOIN k_tes b ON b.murid = a.murid AND b.karya = a.karya AND b.jenis = 'akhir' WHERE a.jenis = 'awal' GROUP BY a.karya"))
    ]);
    const milik = {};
    for (const t of tugas) (milik[t.guru] ||= []).push(t.karya);
    return json({ guru: guru.map(({ id: i, ...x }) => ({ ...x, karya: milik[i] || [] })), bulan: bulan.reverse(), total, misi, tes });
  }

  if (a === "kelas" && !id) {
    if (metode === "GET") {
      return json({ kelas: await semua(db.prepare("SELECT k.id, k.nama, k.kode FROM k_kelas k WHERE k.guru = ?1 ORDER BY k.dibuat DESC").bind(g.id)) });
    }
    if (metode === "POST") {
      const d = await isi(request);
      const nama = teks(d.nama, 40) || tolak(400, "Isi nama kelasnya.");
      const mode = d.mode === undefined ? "sendiri" : d.mode;
      if (!MODE.includes(mode)) tolak(400, "Pilih cara bermainnya.");
      if (d.izin !== true) tolak(400, "Pastikan izin orang tua atau wali sudah diminta.");
      const n = await db.prepare("SELECT COUNT(*) AS n FROM k_kelas WHERE guru = ?1").bind(g.id).first();
      if (n.n >= 40) tolak(400, "Batas 40 kelas sudah tercapai. Hapus kelas lama dulu.");
      const r = crypto.getRandomValues(new Uint32Array(20));
      for (let i = 0; i < 20; i += 2) {
        const kode = KATA[r[i] % KATA.length] + "-" + (100 + (r[i + 1] % 900));
        const k = { id: acak(), nama, kode, mode };
        const h = await db.prepare("INSERT INTO k_kelas (id, guru, nama, kode, mode, garam, dibuat, aktif) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7) ON CONFLICT(kode) DO NOTHING").bind(k.id, g.id, nama, kode, mode, acak(), Date.now()).run();
        if (h.meta.changes) return json({ kelas: k }, 201);
      }
      tolak(503, "Kode kelas belum berhasil dibuat. Coba lagi.");
    }
  }

  if (a === "kelas" && id) {
    const k = await kelasMilik(db, g, id);
    if (b === "balon") {
      const r = await balonGuru(db, k, metode, c, () => isi(request), { json, tolak, acak });
      if (r) return r;
    }
    if (metode === "GET" && !b) {
      const [tugas, murid, hasil, tes, tka] = await Promise.all([
        semua(db.prepare("SELECT karya, tes FROM k_tugas WHERE kelas = ?1 ORDER BY dibuat").bind(k.id)),
        semua(db.prepare("SELECT id, nomor, pesan, anggota, hadir, hadirTanggal, pin IS NULL AS pinKosong FROM k_murid WHERE kelas = ?1 ORDER BY nomor").bind(k.id)),
        semua(db.prepare("SELECT h.murid, h.karya, h.misi, h.selesai, h.awal, h.keliru, h.bintang, h.dibantu, h.kali, h.catatan, h.oleh FROM k_hasil h JOIN k_murid m ON m.id = h.murid WHERE m.kelas = ?1").bind(k.id)),
        semua(db.prepare("SELECT t.murid, t.karya, t.jenis, t.skor FROM k_tes t JOIN k_murid m ON m.id = t.murid WHERE m.kelas = ?1").bind(k.id)),
        tkaGuru(db, k.id)
      ]);
      return json({
        kelas: { id: k.id, nama: k.nama, kode: k.kode, terbuka: k.terbuka, mode: k.mode, jeda: k.jeda }, tugas,
        murid: murid.map((m) => ({ ...m, anggota: daftar(m.anggota), hadir: daftar(m.hadir) })),
        hasil: hasil.map((h) => ({ ...h, catatan: daftar(h.catatan) || [], oleh: daftar(h.oleh) })), tes, tka
      });
    }
    if (metode === "PATCH" && !b) {
      const d = await isi(request);
      const nama = d.nama === undefined ? k.nama : teks(d.nama, 40) || tolak(400, "Isi nama kelasnya.");
      const buka = d.terbuka === undefined ? k.terbuka : d.terbuka ? 1 : 0;
      const mode = d.mode === undefined ? k.mode : d.mode;
      if (!MODE.includes(mode)) tolak(400, "Pilih cara bermainnya.");
      const jeda = d.jeda === undefined ? k.jeda : d.jeda ? 1 : 0;
      await db.prepare("UPDATE k_kelas SET nama = ?1, terbuka = ?2, mode = ?3, jeda = ?4 WHERE id = ?5").bind(nama, buka, mode, jeda, k.id).run();
      return json({ ok: true });
    }
    if (metode === "PUT" && b === "kelompok") {
      const d = await isi(request);
      const K = (Array.isArray(d.kelompok) ? d.kelompok : []).map(nomorAbsen);
      if (!K.length || K.length > MAKS_KELOMPOK) tolak(400, `Buat 1 sampai ${MAKS_KELOMPOK} kelompok.`);
      if (K.some((x) => !x.length)) tolak(400, "Ada kelompok yang masih kosong.");
      const rata = K.flat();
      if (new Set(rata).size !== rata.length) tolak(400, "Ada nomor absen yang masuk ke dua kelompok.");
      // kelompok yang tidak dipakai lagi dihapus beserta hasilnya (guru sudah diperingatkan di layar)
      const sisa = "SELECT id FROM k_murid WHERE kelas = ?1 AND nomor > ?2";
      await db.batch([
        ...["DELETE FROM k_sesi WHERE jenis = 'murid' AND ref IN (" + sisa + ")", "DELETE FROM k_hasil WHERE murid IN (" + sisa + ")", "DELETE FROM k_tes WHERE murid IN (" + sisa + ")", "DELETE FROM k_balon_jawab WHERE murid IN (" + sisa + ")", "DELETE FROM k_murid WHERE kelas = ?1 AND nomor > ?2"].map((q) => db.prepare(q).bind(k.id, KELOMPOK + K.length)),
        ...K.map((x, i) => db.prepare("INSERT INTO k_murid (id, kelas, nomor, garam, anggota, dibuat) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(kelas, nomor) DO UPDATE SET hadir = CASE WHEN anggota = excluded.anggota THEN hadir ELSE NULL END, anggota = excluded.anggota").bind(acak(), k.id, KELOMPOK + i + 1, acak(), JSON.stringify(x), Date.now()))
      ]);
      return json({ ok: true });
    }
    if (metode === "DELETE" && !b) {
      await db.batch(hapusKelas(db, "?1", k.id));
      return json({ ok: true });
    }
    if (metode === "POST" && b === "tugas") {
      const d = await isi(request);
      if (!KARYA.has(d.karya)) tolak(400, "Karya ini belum mendukung Mode Kelas.");
      const tes = d.tes && SOAL[d.karya] ? 1 : 0;
      await db.prepare("INSERT INTO k_tugas (kelas, karya, tes, dibuat) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(kelas, karya) DO UPDATE SET tes = excluded.tes").bind(k.id, d.karya, tes, Date.now()).run();
      return json({ ok: true });
    }
    if (metode === "DELETE" && b === "tugas" && c) {
      await db.batch([
        db.prepare("DELETE FROM k_hasil WHERE karya = ?1 AND murid IN (SELECT id FROM k_murid WHERE kelas = ?2)").bind(c, k.id),
        db.prepare("DELETE FROM k_tes WHERE karya = ?1 AND murid IN (SELECT id FROM k_murid WHERE kelas = ?2)").bind(c, k.id),
        db.prepare("DELETE FROM k_tugas WHERE karya = ?1 AND kelas = ?2").bind(c, k.id)
      ]);
      return json({ ok: true });
    }
  }

  if (a === "murid" && id) {
    const m = await muridMilik(db, g, id);
    if (metode === "POST" && b === "pin") {
      await db.batch([
        db.prepare("UPDATE k_murid SET pin = NULL, gagal = 0, kunci = 0 WHERE id = ?1").bind(m.id),
        db.prepare("DELETE FROM k_sesi WHERE jenis = 'murid' AND ref = ?1").bind(m.id)
      ]);
      return json({ ok: true });
    }
    if (metode === "POST" && b === "pesan") {
      await db.prepare("UPDATE k_murid SET pesan = ?1 WHERE id = ?2").bind(teks((await isi(request)).pesan, 200) || null, m.id).run();
      return json({ ok: true });
    }
    if (metode === "DELETE" && !b) {
      await db.batch(["DELETE FROM k_sesi WHERE jenis = 'murid' AND ref = ?1", "DELETE FROM k_hasil WHERE murid = ?1", "DELETE FROM k_tes WHERE murid = ?1", "DELETE FROM k_balon_jawab WHERE murid = ?1", "DELETE FROM t_progres WHERE pemilik = 'm:' || ?1", "DELETE FROM k_murid WHERE id = ?1"].map((s) => db.prepare(s).bind(m.id)));
      return json({ ok: true });
    }
  }
  return tolak(404, "Alamat tidak dikenal.");
}

async function cekTes(db, m, karya, jenis) {
  if (!SOAL[karya] || !["awal", "akhir"].includes(jenis)) tolak(404, "Tes tidak ditemukan.");
  const t = await db.prepare("SELECT tes FROM k_tugas WHERE kelas = ?1 AND karya = ?2").bind(m.kelas, karya).first();
  if (!t || !t.tes) tolak(404, "Tes tidak ditemukan.");
  if (await db.prepare("SELECT 1 FROM k_tes WHERE murid = ?1 AND karya = ?2 AND jenis = ?3").bind(m.id, karya, jenis).first()) tolak(409, "Tes ini sudah kamu kerjakan.");
  if (jenis === "akhir") {
    const n = await db.prepare("SELECT COUNT(*) AS n FROM k_hasil WHERE murid = ?1 AND karya = ?2 AND selesai = 1").bind(m.id, karya).first();
    if (n.n < KARYA.get(karya).misi.length) tolak(403, "Selesaikan semua misinya dulu.");
  }
  return SOAL[karya][jenis];
}

/* Memeriksa atau membuat murid (nomor + PIN) di sebuah kelas. Dipakai /kelas/ dan TKA Bisa!. */
async function masukNomor(db, k, nomor, pin, kel) {
  let m = await db.prepare("SELECT * FROM k_murid WHERE kelas = ?1 AND nomor = ?2").bind(k.id, nomor).first();
  if (!m && kel) tolak(404, "Kelompok itu tidak ada. Tanyakan pada gurumu.");
  if (!m) {
    if (!k.terbuka) tolak(403, "Pendaftaran kelas ini sudah ditutup. Hubungi gurumu.");
    const garam = acak(), idm = acak();
    const h = await db.prepare("INSERT INTO k_murid (id, kelas, nomor, garam, pin, dibuat) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(kelas, nomor) DO NOTHING")
      .bind(idm, k.id, nomor, garam, await sidik(garam + pin), Date.now()).run();
    if (!h.meta.changes) tolak(409, "Nomor itu baru saja dipakai. Coba masuk lagi.");
    m = { id: idm, nomor };
  } else if (m.pin === null) {
    const h = await db.prepare("UPDATE k_murid SET pin = ?1, gagal = 0, kunci = 0 WHERE id = ?2 AND pin IS NULL").bind(await sidik(m.garam + pin), m.id).run();
    if (!h.meta.changes) tolak(409, "Coba masuk lagi.");
  } else {
    if (m.kunci > Date.now()) tolak(429, "PIN salah terlalu sering. Coba lagi 10 menit lagi, atau minta guru mengatur ulang PIN.");
    if (m.pin !== (await sidik(m.garam + pin))) {
      await db.prepare("UPDATE k_murid SET kunci = CASE WHEN gagal + 1 >= ?1 THEN ?2 ELSE 0 END, gagal = CASE WHEN gagal + 1 >= ?1 THEN 0 ELSE gagal + 1 END WHERE id = ?3").bind(MAKS_PIN, Date.now() + 600000, m.id).run();
      tolak(401, "Nomor ini sudah dipakai dan PIN-nya tidak cocok. Kalau lupa, minta guru mengatur ulang.");
    }
    if (m.gagal) await db.prepare("UPDATE k_murid SET gagal = 0 WHERE id = ?1").bind(m.id).run();
  }
  return m;
}

async function muridApi(metode, jalur, request, env, url) {
  const db = env.DB;
  const a = jalur[0];

  if (metode === "POST" && a === "masuk") {
    const ip = request.headers.get("cf-connecting-ip");
    if (env.BATAS_MASUK && ip && !(await env.BATAS_MASUK.limit({ key: ip })).success) tolak(429, "Terlalu banyak percobaan. Tunggu satu menit, ya.");
    const d = await isi(request);
    const kode = teks(d.kode, 20).toUpperCase().replace(/\s*-\s*|\s+/g, "-");
    const k = await db.prepare("SELECT id, nama, kode, terbuka, mode, garam FROM k_kelas WHERE kode = ?1").bind(kode).first();
    if (!k) tolak(404, "Kode kelas itu tidak ditemukan. Periksa lagi hurufnya.");
    // selama gim pembuka berjalan, cara masuk mengikuti pilihan guru untuk gim itu
    const gim = await balonAktif(db, k.id);
    if (gim) k.mode = gim.mode;
    const kel = k.mode === "kelompok";
    if (d.nomor === undefined && d.kelompok === undefined) {
      const K = kel ? await semua(db.prepare("SELECT nomor, anggota, pin IS NULL AS baru FROM k_murid WHERE kelas = ?1 AND anggota IS NOT NULL ORDER BY nomor").bind(k.id)) : [];
      return json({ kelas: { nama: k.nama, kode: k.kode, mode: k.mode }, kelompok: K.map((x) => ({ nomor: x.nomor - KELOMPOK, anggota: daftar(x.anggota), baru: x.baru })) });
    }
    const nomor = kel
      ? KELOMPOK + (bulat(Number(d.kelompok), 1, MAKS_KELOMPOK) ?? tolak(400, "Pilih kelompokmu dulu."))
      : bulat(Number(d.nomor), 1, MAKS_ABSEN) ?? tolak(400, `Nomor absen harus antara 1 dan ${MAKS_ABSEN}.`);
    if (!/^\d{4}$/.test(String(d.pin || ""))) tolak(400, "PIN harus 4 angka.");
    const m = await masukNomor(db, k, nomor, String(d.pin), kel);
    // sidik pemakai kelompok dicatat setelah kehadiran diisi (alamat hadir)
    if (!kel) await db.batch(await catatAktif(db, k, m));
    return json({ token: await buatSesi(db, "murid", m.id, 180 * HARI), id: m.id, nomor, kelas: { nama: k.nama, kode: k.kode } });
  }

  const m = await muridMasuk(request, env);
  const kls = { id: m.kelas, garam: m.garam };

  if (metode === "GET" && a === "saya") {
    const [tugas, hasil, tes] = await Promise.all([
      semua(db.prepare("SELECT karya, tes FROM k_tugas WHERE kelas = ?1 ORDER BY dibuat").bind(m.kelas)),
      semua(db.prepare("SELECT karya, misi, selesai, bintang, dibantu FROM k_hasil WHERE murid = ?1").bind(m.id)),
      semua(db.prepare("SELECT karya, jenis, skor FROM k_tes WHERE murid = ?1").bind(m.id))
    ]);
    const kelompok = m.anggota ? { nomor: m.nomor - KELOMPOK, anggota: daftar(m.anggota), hadir: m.hadirTanggal === hariIni() ? daftar(m.hadir) : null } : null;
    return json({ nomor: m.nomor, kelompok, kelas: { nama: m.nama, kode: m.kode, jeda: m.jeda, mode: m.mode }, ...(await balonUntuk(db, m)), pesan: m.pesan, tugas, hasil, tes });
  }
  if (metode === "GET" && a === "jeda") return json({ jeda: m.jeda, ...(await balonUntuk(db, m)) });
  if (a === "balon") {
    const r = await balonMurid(db, m, metode, jalur[1], () => isi(request), () => catatAktif(db, kls, m), { json, tolak, bulat });
    if (r) return r;
  }
  if (metode === "POST" && a === "hadir") {
    if (!m.anggota) tolak(400, "Ini bukan kelompok.");
    const anggota = daftar(m.anggota), hadir = nomorAbsen((await isi(request)).hadir).filter((n) => anggota.includes(n));
    if (!hadir.length) tolak(400, "Centang anggota yang ikut hari ini.");
    m.hadir = JSON.stringify(hadir);
    await db.batch([db.prepare("UPDATE k_murid SET hadir = ?1, hadirTanggal = ?2 WHERE id = ?3").bind(m.hadir, hariIni(), m.id), ...(await catatAktif(db, kls, m))]);
    return json({ ok: true });
  }
  if (metode === "POST" && a === "keluar") {
    await db.prepare("DELETE FROM k_sesi WHERE token = ?1").bind(m.sesi).run();
    return json({ ok: true });
  }
  if (metode === "POST" && a === "pesan") {
    await db.prepare("UPDATE k_murid SET pesan = NULL WHERE id = ?1").bind(m.id).run();
    return json({ ok: true });
  }
  if (metode === "POST" && a === "hasil") {
    const d = await isi(request);
    const k = KARYA.get(d.karya);
    const misi = k ? bulat(d.misi, 1, k.misi.length) : null;
    if (!misi) tolak(400, "Misi tidak dikenal.");
    if (!(await db.prepare("SELECT 1 FROM k_tugas WHERE kelas = ?1 AND karya = ?2").bind(m.kelas, k.id).first())) return json({ ok: false, bukanTugas: true });
    const kini = Date.now();
    if (d.selesai !== true) {
      await db.batch([db.prepare("INSERT INTO k_hasil (murid, karya, misi, waktu) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(murid, karya, misi) DO NOTHING").bind(m.id, k.id, misi, kini), ...(await catatAktif(db, kls, m))]);
      return json({ ok: true });
    }
    // karya yang dibaca lewat assets/kelas-baca.js tidak selalu punya hitungan keliru atau bintang
    const wajib = (v, min, maks) => (v == null && !k.saran ? null : bulat(v, min, maks) ?? tolak(400, "Data hasil tidak lengkap."));
    const keliru = wajib(d.keliru, 0, 500);
    const bintang = wajib(d.bintang, 1, 3);
    const catatan = (Array.isArray(d.catatan) ? d.catatan : []).slice(0, 6).map((x) => teks(x, 160)).filter(Boolean);
    await db.batch([
      db.prepare("INSERT INTO k_hasil (murid, karya, misi, selesai, awal, keliru, bintang, dibantu, kali, catatan, waktu, oleh) VALUES (?1, ?2, ?3, 1, ?4, ?4, ?5, ?6, 1, ?7, ?8, ?9) ON CONFLICT(murid, karya, misi) DO UPDATE SET selesai = 1, awal = COALESCE(awal, excluded.awal), keliru = excluded.keliru, bintang = excluded.bintang, dibantu = excluded.dibantu, kali = kali + 1, catatan = excluded.catatan, waktu = excluded.waktu, oleh = excluded.oleh")
        .bind(m.id, k.id, misi, keliru, bintang, d.dibantu ? 1 : 0, JSON.stringify(catatan), kini, m.hadir),
      ...(await catatAktif(db, kls, m))
    ]);
    return json({ ok: true });
  }
  if (metode === "GET" && a === "tes") {
    const s = await cekTes(db, m, url.searchParams.get("karya"), url.searchParams.get("jenis"));
    return json({ soal: s.map(([t, o]) => ({ t, o })) });
  }
  if (metode === "POST" && a === "tes") {
    const d = await isi(request);
    const s = await cekTes(db, m, d.karya, d.jenis);
    if (!Array.isArray(d.jawaban) || d.jawaban.length !== s.length || d.jawaban.some((x) => bulat(x, 0, 3) === null)) tolak(400, "Jawab semua soal dulu.");
    const skor = Math.round((s.filter((q, i) => q[2] === d.jawaban[i]).length / s.length) * 100);
    await db.batch([db.prepare("INSERT OR IGNORE INTO k_tes (murid, karya, jenis, jawaban, skor, waktu) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(m.id, d.karya, d.jenis, JSON.stringify(d.jawaban), skor, Date.now()), ...(await catatAktif(db, kls, m))]);
    return json({ skor });
  }
  return tolak(404, "Alamat tidak dikenal.");
}

/* /api/kelas/m/... untuk murid, /api/kelas/... untuk guru dan Founder */
export async function tanganiKelas(request, env, url) {
  try {
    const metode = request.method;
    if (metode !== "GET") {
      const asal = request.headers.get("origin");
      if (asal !== url.origin) tolak(403, "Permintaan ditolak.");
    }
    await pastikanSkema(env.DB);
    const jalur = url.pathname.slice("/api/kelas/".length).split("/").map(decodeURIComponent);
    if (jalur[0] === "tka") return await tkaApi(metode, jalur.slice(1), request, env, { json, tolak, acak, sidik, isi, teks, bulat, buatSesi, bacaSesi, masukNomor, catatAktif, KATA });
    return jalur[0] === "m" ? await muridApi(metode, jalur.slice(1), request, env, url) : await guruApi(metode, jalur, request, env, url);
  } catch (e) {
    if (e instanceof Galat) return json({ ok: false, pesan: e.message }, e.status);
    console.error("kelas", e && e.message);
    return json({ ok: false, pesan: "Mode Kelas sedang tidak tersedia. Coba lagi sebentar." }, 503);
  }
}
