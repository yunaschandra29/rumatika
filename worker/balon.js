/*
  RUMATIKA — Balap Kelas, gim pembuka di Mode Kelas (nama kerja di kode: "balon")
  Lima soal, satu pembalap per gawai. Guru memilih mode kelompok atau mandiri dan jenis balapannya;
  layar kelas hanya menampilkan soal dan laju balapan, dan pembalap maju begitu jawabannya masuk.
  Setiap jawaban disertai tingkat keyakinan; nilainya membuat jujur bahwa masih ragu lebih menguntungkan
  daripada menebak sambil mengaku yakin (lihat POIN). Kecepatan menjawab tidak dinilai.

  Tabel D1:
    k_balon        satu baris = satu permainan. tahap: lobi -> (soal -> hasil) x5 -> selesai
    k_balon_jawab  no = 0 berarti gawai itu sudah bergabung; no = 1..5 jawaban tiap soal
  Fungsi susunGuru dan susunMurid tidak menyentuh database, supaya bisa dipakai juga di pratinjau.
*/
import { susunSoal, TOPIK, BANYAK } from "./balon-soal.js";

export const SKEMA_BALON = [
  "CREATE TABLE IF NOT EXISTS k_balon (id TEXT PRIMARY KEY, kelas TEXT NOT NULL, topik TEXT NOT NULL, mode TEXT NOT NULL, arena TEXT NOT NULL, soal TEXT NOT NULL, durasi INTEGER NOT NULL, tahap TEXT NOT NULL DEFAULT 'lobi', no INTEGER NOT NULL DEFAULT 0, buka INTEGER NOT NULL DEFAULT 0, rata INTEGER, dibuat INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS k_balon_kelas ON k_balon (kelas, dibuat)",
  "CREATE TABLE IF NOT EXISTS k_balon_jawab (balon TEXT NOT NULL, murid TEXT NOT NULL, no INTEGER NOT NULL, pilih INTEGER, yakin INTEGER, PRIMARY KEY (balon, murid, no))",
  "CREATE INDEX IF NOT EXISTS k_balon_jawab_murid ON k_balon_jawab (murid)"
];
const DURASI = [30, 45, 60, 90], MODE = ["kelompok", "sendiri"], ARENA = ["karung", "mobil", "balon"];
const LONGGAR = 1500; // ms, untuk jawaban yang masih di perjalanan
const semua = async (p) => (await p.all()).results;

/* meter yang didapat dari satu soal */
export const POIN = { yakin: [0, 400], ragu: [100, 300] };
export function poin(q, j, no) {
  if (!j || j.pilih === null) return 0;
  return POIN[j.yakin ? "yakin" : "ragu"][j.pilih === q.k ? 1 : 0] * (no === BANYAK ? 2 : 1);
}
const judul = (t) => (TOPIK.find((x) => x.id === t) || {}).judul || "";
const sisa = (b, kini) => (b.tahap === "soal" ? b.buka + b.durasi * 1000 - kini : 0);
const terbahas = (b) => (b.tahap === "soal" ? b.no - 1 : b.no);

/* ringkasan satu soal untuk pembahasan dan rekap */
function ringkas(q, J) {
  const sebar = q.o.map((_, i) => J.filter((j) => j.pilih === i).length);
  const yakinKeliru = J.filter((j) => j.pilih !== q.k && j.yakin).length;
  let u = -1;
  sebar.forEach((n, i) => { if (i !== q.k && n && (u < 0 || n > sebar[u])) u = i; });
  return { ...q, sebar, yakinKeliru, utama: u };
}

/* b: baris k_balon, soal: hasil JSON.parse(b.soal), J: jawaban, ikut: [{ id, nomor }] */
export function susunGuru(b, soal, J, ikut, kini, rekor = null) {
  const tinggi = {}, akhir = b.no;
  for (const m of ikut) tinggi[m.id] = 0;
  for (const j of J) if (j.no > 0 && j.no <= akhir) tinggi[j.murid] = (tinggi[j.murid] || 0) + poin(soal[j.no - 1], j, j.no);
  const d = { id: b.id, topik: b.topik, judul: judul(b.topik), mode: b.mode, arena: b.arena, tahap: b.tahap, no: b.no, n: BANYAK, durasi: b.durasi, sisa: sisa(b, kini), ikut, tinggi, terjawab: J.filter((j) => j.no === b.no && b.no > 0).map((j) => j.murid) };
  if (b.tahap === "lobi") d.tinjau = soal;
  if (b.tahap === "soal") d.soal = { t: soal[b.no - 1].t, o: soal[b.no - 1].o };
  if (b.tahap === "hasil") d.soal = ringkas(soal[b.no - 1], J.filter((j) => j.no === b.no));
  if (b.tahap === "selesai") {
    d.rekap = soal.map((q, i) => ringkas(q, J.filter((j) => j.no === i + 1)));
    d.rata = b.rata; d.rekor = rekor;
  }
  return d;
}
export function susunMurid(b, soal, J, kini) {
  const akhir = terbahas(b), d = { id: b.id, judul: judul(b.topik), arena: b.arena, tahap: b.tahap, no: b.no, n: BANYAK, durasi: b.durasi, sisa: sisa(b, kini), ikut: J.some((j) => j.no === 0) };
  d.tinggi = J.reduce((n, j) => n + (j.no > 0 && j.no <= akhir ? poin(soal[j.no - 1], j, j.no) : 0), 0);
  const j = J.find((x) => x.no === b.no && b.no > 0), q = soal[b.no - 1];
  d.jawab = j ? { pilih: j.pilih, yakin: j.yakin } : null;
  if (b.tahap === "soal") d.soal = { t: q.t, o: q.o };
  if (b.tahap === "hasil") d.soal = { t: q.t, o: q.o, k: q.k, a: q.a, naik: poin(q, j, b.no) };
  return d;
}
/* rata-rata ketinggian kelas; yang bergabung tetapi tidak menjawab dihitung 0 */
export function rataKelas(soal, J) {
  const M = new Set(J.map((j) => j.murid));
  if (!M.size) return 0;
  return Math.round(J.reduce((n, j) => n + (j.no > 0 ? poin(soal[j.no - 1], j, j.no) : 0), 0) / M.size);
}
/* tahap berikutnya, atau null bila tindakannya tidak berlaku */
export function langkah(b, aksi, kini) {
  if (aksi === "buka" && (b.tahap === "lobi" || b.tahap === "hasil") && b.no < BANYAK) return { tahap: "soal", no: b.no + 1, buka: kini };
  if (aksi === "bahas" && b.tahap === "soal") return { tahap: "hasil", no: b.no, buka: b.buka };
  if (aksi === "selesai" && b.tahap === "hasil" && b.no === BANYAK) return { tahap: "selesai", no: b.no, buka: b.buka };
  return null;
}

const HAPUS = (syarat) => ["DELETE FROM k_balon_jawab WHERE balon IN (SELECT id FROM k_balon WHERE " + syarat + ")", "DELETE FROM k_balon WHERE " + syarat];
/* dipanggil saat kelas dihapus; syarat memilih id kelas */
export const hapusBalonKelas = (syarat) => HAPUS("kelas IN (" + syarat + ")");

/* /api/kelas/kelas/<kelas>/balon[/<balon>] — kepemilikan kelas sudah diperiksa pemanggil */
export async function balonGuru(db, k, metode, id, baca, { json, tolak, acak }) {
  const kini = Date.now();
  if (!id && metode === "GET") {
    const R = await semua(db.prepare("SELECT id, topik, mode, tahap, rata, dibuat FROM k_balon WHERE kelas = ?1 ORDER BY dibuat DESC LIMIT 30").bind(k.id));
    return json({ topik: TOPIK, riwayat: R.map((r) => ({ ...r, judul: judul(r.topik) })) });
  }
  if (!id && metode === "POST") {
    const d = await baca();
    if (!TOPIK.some((t) => t.id === d.topik)) tolak(400, "Pilih babnya dulu.");
    if (!DURASI.includes(d.durasi)) tolak(400, "Pilih waktu per soal.");
    if (!MODE.includes(d.mode) || !ARENA.includes(d.arena)) tolak(400, "Pilih cara main dan balapannya.");
    if (d.mode === "kelompok" && !(await db.prepare("SELECT 1 FROM k_murid WHERE kelas = ?1 AND anggota IS NOT NULL").bind(k.id).first())) tolak(400, "Bagi kelompok dulu di tab Kelompok.");
    const b = { id: acak(), kelas: k.id, topik: d.topik, mode: d.mode, arena: d.arena, soal: JSON.stringify(susunSoal(d.topik)), durasi: d.durasi, tahap: "lobi", no: 0, buka: 0, dibuat: kini };
    await db.batch([
      ...HAPUS("kelas = ?1 AND tahap <> 'selesai'").map((s) => db.prepare(s).bind(k.id)),
      db.prepare("INSERT INTO k_balon (id, kelas, topik, soal, durasi, dibuat, mode, arena) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)").bind(b.id, k.id, b.topik, b.soal, b.durasi, kini, b.mode, b.arena),
      db.prepare("UPDATE k_kelas SET jeda = 0, aktif = ?1 WHERE id = ?2").bind(kini, k.id)
    ]);
    return json(susunGuru(b, JSON.parse(b.soal), [], [], kini), 201);
  }
  if (!id) return null;
  const ambil = async () => (await db.prepare("SELECT * FROM k_balon WHERE id = ?1 AND kelas = ?2").bind(id, k.id).first()) || tolak(404, "Permainan ini sudah tidak ada.");
  let b = await ambil();
  if (metode === "DELETE") {
    await db.batch(HAPUS("id = ?1").map((s) => db.prepare(s).bind(b.id)));
    return json({ ok: true });
  }
  if (metode === "POST") {
    const d = await baca();
    if (d.aksi === "acak" && b.tahap === "lobi") {
      await db.prepare("UPDATE k_balon SET soal = ?1 WHERE id = ?2 AND tahap = 'lobi'").bind(JSON.stringify(susunSoal(b.topik)), b.id).run();
    } else if (d.no === b.no) {
      // tombol yang tertekan dua kali tidak melompati soal: no dan tahap harus masih sama
      const l = langkah(b, d.aksi, kini);
      if (l) await db.prepare("UPDATE k_balon SET tahap = ?1, no = ?2, buka = ?3 WHERE id = ?4 AND tahap = ?5 AND no = ?6").bind(l.tahap, l.no, l.buka, b.id, b.tahap, b.no).run();
      if (l && l.tahap === "selesai") {
        const J = await semua(db.prepare("SELECT murid, no, pilih, yakin FROM k_balon_jawab WHERE balon = ?1").bind(b.id));
        await db.prepare("UPDATE k_balon SET rata = ?1 WHERE id = ?2").bind(rataKelas(JSON.parse(b.soal), J), b.id).run();
      }
    }
    b = await ambil();
  } else if (metode !== "GET") return null;
  const [J, ikut, r] = await Promise.all([
    semua(db.prepare("SELECT murid, no, pilih, yakin FROM k_balon_jawab WHERE balon = ?1 AND no > 0").bind(b.id)),
    semua(db.prepare("SELECT m.id, m.nomor FROM k_balon_jawab j JOIN k_murid m ON m.id = j.murid WHERE j.balon = ?1 AND j.no = 0 ORDER BY m.nomor").bind(b.id)),
    b.tahap === "selesai" ? db.prepare("SELECT MAX(rata) AS r FROM k_balon WHERE kelas = ?1 AND dibuat < ?2 AND mode = ?3").bind(k.id, b.dibuat, b.mode).first() : null
  ]);
  return json(susunGuru(b, JSON.parse(b.soal), J, ikut, Date.now(), r ? r.r : null));
}

/* { id, mode } permainan yang sedang berjalan di kelas ini; permainan yang ditinggal lebih dari 3 jam diabaikan */
export async function balonAktif(db, kelas) {
  return db.prepare("SELECT id, mode FROM k_balon WHERE kelas = ?1 AND tahap <> 'selesai' AND dibuat > ?2 ORDER BY dibuat DESC LIMIT 1").bind(kelas, Date.now() - 3 * 3600000).first();
}
/* untuk gawai yang sudah masuk: id bila cara masuknya cocok, atau pindah = cara masuk yang diperlukan */
export async function balonUntuk(db, m) {
  const b = await balonAktif(db, m.kelas);
  if (!b) return {};
  return (b.mode === "kelompok") === !!m.anggota ? { balon: b.id } : { pindah: b.mode };
}

/* /api/kelas/m/balon — m: baris murid atau kelompok yang sedang masuk */
export async function balonMurid(db, m, metode, id, baca, catat, { json, tolak, bulat }) {
  const b = await db.prepare("SELECT * FROM k_balon WHERE id = ?1 AND kelas = ?2").bind(String(id || ""), m.kelas).first();
  if (!b) tolak(404, "Permainannya sudah ditutup guru.");
  const soal = JSON.parse(b.soal), gabung = db.prepare("INSERT OR IGNORE INTO k_balon_jawab (balon, murid, no) VALUES (?1, ?2, 0)").bind(b.id, m.id);
  if (metode === "POST") {
    const d = await baca();
    if (d.no === 0) {
      if (b.tahap !== "selesai") await db.batch([gabung, ...(await catat())]);
    } else {
      const pilih = bulat(d.pilih, 0, 3);
      if (pilih === null || typeof d.yakin !== "boolean") tolak(400, "Jawabannya belum lengkap.");
      if (b.tahap !== "soal" || d.no !== b.no || sisa(b, Date.now()) < -LONGGAR) tolak(409, "Waktu untuk soal ini sudah habis.");
      await db.batch([gabung, db.prepare("INSERT OR IGNORE INTO k_balon_jawab (balon, murid, no, pilih, yakin) VALUES (?1, ?2, ?3, ?4, ?5)").bind(b.id, m.id, b.no, pilih, d.yakin ? 1 : 0)]);
    }
  } else if (metode !== "GET") return null;
  const J = await semua(db.prepare("SELECT no, pilih, yakin FROM k_balon_jawab WHERE balon = ?1 AND murid = ?2").bind(b.id, m.id));
  return json(susunMurid(b, soal, J, Date.now()));
}
