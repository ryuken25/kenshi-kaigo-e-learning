// Pembatas laju berbasis tabel `rate_limits` (migrasi 009), jadi hitungannya sama
// di semua instance serverless. Satu UPSERT atomik: kalau jendelanya sudah lewat,
// hitungan mulai lagi dari 1; kalau belum, bertambah satu.
//
// GAGAL-TERBUKA dengan sengaja: kalau query-nya sendiri error (tabel belum ada,
// database baru bangun), permintaan DILOLOSKAN. Pembatas laju yang ikut mematikan
// login saat database tersendat lebih merugikan daripada membiarkan beberapa
// permintaan lewat. Batas di memori pada magic-link tetap jadi lapis cadangan.
export async function takeRate(sql, key, max, windowSec) {
  try {
    const r = await sql`
      INSERT INTO rate_limits AS r (key, window_start, hits) VALUES (${key}, now(), 1)
      ON CONFLICT (key) DO UPDATE SET
        hits = CASE WHEN r.window_start < now() - make_interval(secs => ${windowSec}) THEN 1 ELSE r.hits + 1 END,
        window_start = CASE WHEN r.window_start < now() - make_interval(secs => ${windowSec}) THEN now() ELSE r.window_start END
      RETURNING hits`;
    return (r[0]?.hits ?? 1) <= max;
  } catch (e) {
    console.error('rate limit dilewati:', e.message);
    return true;
  }
}

// Batas tulis per akun: 120 mutasi per menit. Pemakaian normal paling banyak
// beberapa per menit (satu kuis = satu POST), jadi ini cuma menahan skrip yang
// membanjiri API dengan sesi yang sah. Kembalikan true kalau sudah ditolak.
export async function tooManyWrites(sql, res, userId) {
  if (await takeRate(sql, `w:${userId}`, 120, 60)) return false;
  res.status(429).setHeader('Cache-Control', 'no-store').setHeader('Retry-After', '60').json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' });
  return true;
}
