import { db } from '../_db.mjs';
import { runBackup } from './_backup.mjs';

// GET /api/cron/keepalive — satu query sepele supaya database tidak dianggap nganggur.
//
// KENAPA ADA: Supabase paket gratis MEM-PAUSE project setelah ~7 hari tanpa aktivitas.
// Itu betul-betul terjadi pada 2026-09-16: `kenshi-kaigo-sg` berstatus INACTIVE,
// dan akibatnya SETIAP percakapan dengan database gagal — login termasuk. Halaman
// depan tetap tampil (static) sehingga dari luar situsnya kelihatan hidup; yang mati
// hanya apa pun yang menyentuh Postgres. Pemulihannya butuh restore manual lewat
// Management API dan sekitar tiga menit.
//
// Dijadwalkan harian lewat "crons" di vercel.json. Satu SELECT per hari sudah cukup
// menghitung sebagai aktivitas, dan bebannya nol.
//
// AKSES: Vercel membuang header `x-vercel-*` yang datang dari luar, jadi keberadaan
// `x-vercel-cron` hanya mungkin berasal dari penjadwal Vercel sendiri. CRON_SECRET
// diterima sebagai jalur kedua supaya bisa diuji manual tanpa menunggu jadwal.
// Selain keduanya: 403 — endpoint ini tidak perlu terbuka untuk umum.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const dariCron = req.headers['x-vercel-cron'] !== undefined;
  const rahasia = process.env.CRON_SECRET;
  const cocok = rahasia && req.headers.authorization === `Bearer ${rahasia}`;
  if (!dariCron && !cocok) return res.status(403).json({ error: 'forbidden' });

  try {
    const sql = db();
    const r = await sql`SELECT 1 AS ok`;
    // Sapu harian: baris yang sudah tidak ada gunanya dibuang supaya tabelnya tidak
    // tumbuh terus dan tidak menyimpan jejak lebih lama dari perlunya. Gagal di sini
    // tidak boleh menggagalkan keepalive.
    try {
      await sql`DELETE FROM magic_tokens WHERE expires_at < now() - interval '7 days'`;
      await sql`DELETE FROM app_sessions WHERE expires_at < now() - interval '30 days' OR revoked_at < now() - interval '30 days'`;
      await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`;
    } catch (e) { console.error('sapu harian gagal:', e.message); }
    // Cadangan harian ikut di sini; gagalnya dilaporkan tapi tidak menggagalkan keepalive.
    const backup = await runBackup();
    return res.status(200).json({ ok: r[0]?.ok === 1, backup, at: new Date().toISOString() });
  } catch (e) {
    // Sengaja 503, bukan 500: kalau database sedang di-pause atau baru bangun, ini
    // bukan bug aplikasi — dan status itu yang membedakannya di log Vercel.
    console.error('keepalive gagal:', e.message);
    return res.status(503).json({ ok: false, error: 'db_unreachable' });
  }
}
