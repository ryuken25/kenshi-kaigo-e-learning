import { db } from './_db.mjs';
import { tooManyWrites } from './_rate.mjs';
import { requireUser, syncTotalXp, tungguHasil, rejectCrossSite } from './_auth.mjs';
import { unlockServer } from './_achievements.mjs';
import finalData from '../src/content/final/index.js';
import { PARTS, PER_PART, UUID_RE, sanitizeAnswers, finalXpFor, buildReview, isCorrectAnswer } from './_final.mjs';

// GET  /api/final              — progress ujian semua tahun {progress, prefMode}.
// POST /api/final              — submit satu bagian (25 soal).
// POST /api/final/local-merge  — angkat data lama / offline (final/local-merge.mjs).
// PATCH /api/final             — simpan preferensi mode ke app_users.pref_final_mode.
//
// KEAMANAN (pola sama dengan api/progress.mjs):
// - correct TIDAK dipercaya dari client — server menghitung ulang dari bank soal
//   deterministik (PRNG FNV-1a+mulberry32, tanpa Math.random), jadi kunci jawaban
//   bisa direkonstruksi identik di server. Jawaban yang tidak cocok kunci diabaikan.
// - attemptId wajib UUID; idempotensi per attempt_id+user via final_attempts
//   (replay mengembalikan response cache, tidak pernah mendobel attempts/XP).
// - XP ujian disimpan di final_progress.xp_earned; total_xp direcompute gabungan
//   (syncTotalXp) dan dicatat ke app_users supaya leaderboard konsisten.
// - `review` (GET & POST) cuma {no, chosen, correct} — buildReview di _final.mjs.
//   Kunci jawaban TIDAK PERNAH dikirim ke client, termasuk untuk soal yang salah.
const YEARS = Object.keys(finalData).map(Number);

// Achievement ujian dihitung server dari final_progress. Syaratnya harus cocok dengan teks di
// src/bahasa/pencapaian.js. Satu tahun = 5 bagian x 25 soal = 125, jadi 60% = 75 dan 90% = 113.
// Lencana yang sudah terlanjur terbuka tidak dicabut.
async function unlockExamAchievements(sql, userId) {
  const tahun = await sql`
    SELECT year, COUNT(*)::int bagian, SUM(best_correct)::int benar, MAX(best_correct)::int maks
    FROM final_progress WHERE user_id = ${userId} GROUP BY year`;
  const lengkap = tahun.filter(t => t.bagian === PARTS), penuh = PARTS * PER_PART, ids = [];
  if (lengkap.length) ids.push('exam-first');
  if (lengkap.some(t => t.benar >= penuh * 0.6)) ids.push('exam-pass');
  if (lengkap.some(t => t.benar >= penuh * 0.9)) ids.push('exam-gold');
  if (tahun.length >= YEARS.length) ids.push('exam-all-years');
  if (tahun.some(t => t.maks === PER_PART)) ids.push('perfect-part');
  return unlockServer(sql, userId, ids);
}

export default async function handler(req, res) {
  try {
    const sql = db();
    const user = await requireUser(sql, req);
    if (!user) return res.status(401).json({ error: 'Not signed in' });
    // Mutasi lintas situs ditolak (lapis kedua di luar cookie SameSite=Lax).
    if (req.method !== 'GET' && rejectCrossSite(req, res)) return;
    if (req.method !== 'GET' && await tooManyWrites(sql, res, user.id)) return;

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'private, no-store');
      const rows = await sql`SELECT year, part, mode, correct_count, answered, best_correct, attempts, xp_earned, answers, last_attempt FROM final_progress WHERE user_id = ${user.id}`;
      const progress = {};
      for (const r of rows) {
        // review dihitung ULANG dari kolom answers (bukan disimpan), supaya layar hasil
        // tetap benar setelah refresh. answers = jawaban attempt TERBAIK (lihat upsert POST).
        const qs = finalData[r.year] ? finalData[r.year].questions.slice((r.part - 1) * PER_PART, r.part * PER_PART) : [];
        (progress[r.year] ||= {})[r.part] = {
          best: r.best_correct, answered: r.answered, attempts: r.attempts,
          mode: r.mode, xp: r.xp_earned, lastAttempt: r.last_attempt,
          review: buildReview(qs, r.answers),
        };
      }
      return res.status(200).json({ progress, prefMode: user.pref_final_mode === 'exam' ? 'exam' : 'practice' });
    }

    if (req.method === 'PATCH') {
      const mode = req.body?.mode;
      if (mode !== 'practice' && mode !== 'exam')
        return res.status(400).json({ error: 'invalid_input', message: 'mode must be practice|exam' });
      await sql`UPDATE app_users SET pref_final_mode = ${mode}, updated_at = now() WHERE id = ${user.id}`;
      return res.status(200).json({ ok: true, prefMode: mode });
    }

    if (req.method === 'POST') {
      // ===== SUBMIT SATU BAGIAN =====
      const body = req.body || {};
      if (body.pemilik && body.pemilik !== user.id) return res.status(401).json({ error: 'Not signed in' }); // ujian milik akun lain
      const year = Number(body.year), part = Number(body.part);
      const attemptId = String(body.attemptId || '');
      if (!finalData[year])
        return res.status(400).json({ error: 'invalid_input', message: 'year not available' });
      if (!Number.isInteger(part) || part < 1 || part > PARTS)
        return res.status(400).json({ error: 'invalid_input', message: 'part out of range' });
      if (!attemptId) return res.status(400).json({ error: 'invalid_input', message: 'attemptId required' });
      if (!UUID_RE.test(attemptId))
        return res.status(400).json({ error: 'invalid_input', message: 'attemptId must be a UUID' });

      const clean = sanitizeAnswers(body.answers, part);
      if (!clean) return res.status(400).json({ error: 'invalid_input', message: 'answers object required' });

      const mode = body.mode === 'exam' ? 'exam' : body.mode === 'practice' ? 'practice' : null;
      let durationMs = Number(body.durationMs);
      if (!Number.isFinite(durationMs) || durationMs < 0 || durationMs > 3600000) durationMs = 0;
      durationMs = Math.round(durationMs);

      // Idempotensi di-scope ke user (pola progress.mjs): tanpa AND user_id, replay
      // attemptId user lain membocorkan response mereka.
      const ambil = () => sql`SELECT response FROM final_attempts WHERE attempt_id = ${attemptId} AND user_id = ${user.id}`;
      let lama = await tungguHasil(ambil);
      if (lama && !lama.pending) return res.status(200).json(lama);

      // Hitung ulang jawaban benar dari bank soal — klaim client tidak dipakai.
      const qs = finalData[year].questions.slice((part - 1) * PER_PART, part * PER_PART);
      let correct = 0;
      for (const x of qs) if (clean[String(x.no)] !== undefined && isCorrectAnswer(x, clean[String(x.no)])) correct++;
      const answered = Object.keys(clean).length;

      const existing = await sql`SELECT * FROM final_progress WHERE user_id = ${user.id} AND year = ${year} AND part = ${part}`;
      const prevXp = existing[0]?.xp_earned || 0;
      let row = existing[0];
      if (!lama) {
        // Klaim attemptId dan nilainya ditulis dalam SATU statement (driver HTTP Neon: satu statement =
        // satu transaksi). Kiriman kembar tidak dapat baris klaim, jadi tidak menulis apa pun.
        // Percobaan pertama atau ulangan ditentukan oleh konfliknya sendiri, bukan oleh SELECT di atas.
        row = (await sql`
          WITH klaim AS (
            INSERT INTO final_attempts(attempt_id, user_id, year, part, response)
            VALUES (${attemptId}, ${user.id}, ${year}, ${part}, ${JSON.stringify({ pending: true, xpLama: prevXp })})
            ON CONFLICT (attempt_id) DO NOTHING RETURNING user_id
          )
          INSERT INTO final_progress(user_id, year, part, mode, correct_count, answered, best_correct, attempts, xp_earned, duration_ms, answers, first_done_at, last_attempt)
          SELECT user_id, ${year}::int, ${part}::int, ${mode || existing[0]?.mode || 'practice'}::text, ${correct}::int, ${answered}::int, ${correct}::int, 1,
                 ${finalXpFor({ correct, isRepeat: false })}::int, ${durationMs}::bigint, ${JSON.stringify(clean)}::jsonb, now(), now()
          FROM klaim
          ON CONFLICT (user_id, year, part) DO UPDATE SET
            mode = EXCLUDED.mode,
            correct_count = EXCLUDED.correct_count,
            answered = EXCLUDED.answered,
            best_correct = GREATEST(final_progress.best_correct, EXCLUDED.best_correct),
            attempts = final_progress.attempts + 1,
            xp_earned = GREATEST(final_progress.xp_earned, ${finalXpFor({ correct, isRepeat: true })}::int),
            duration_ms = EXCLUDED.duration_ms,
            answers = CASE WHEN EXCLUDED.best_correct > final_progress.best_correct THEN EXCLUDED.answers ELSE final_progress.answers END,
            last_attempt = now()
          RETURNING *
        `)[0];
        if (!row) {
          lama = await tungguHasil(ambil);
          if (!lama) return res.status(409).json({ error: 'attempt_conflict', message: 'attemptId sudah dipakai' });
          if (!lama.pending) return res.status(200).json(lama);
          row = (await sql`SELECT * FROM final_progress WHERE user_id = ${user.id} AND year = ${year} AND part = ${part}`)[0];
        }
      }

      const xpDelta = Math.max(0, row.xp_earned - (lama ? lama.xpLama : prevXp));
      const totalXp = await syncTotalXp(sql, user.id);
      const newAchievements = await unlockExamAchievements(sql, user.id);

      const responseBody = {
        ok: true, year, part, correct, answered,
        best: row.best_correct, attempts: row.attempts, mode: row.mode,
        score: Math.round((row.best_correct / PER_PART) * 100),
        xpDelta, totalXp, newAchievements, saved: true,
        // review attempt ini (dari clean, bukan row.answers) — ikut masuk cache response
        // di final_attempts, jadi replay attemptId yang sama mengembalikan review identik.
        review: buildReview(qs, clean),
      };
      await sql`UPDATE final_attempts SET response = ${JSON.stringify(responseBody)} WHERE attempt_id = ${attemptId} AND user_id = ${user.id}`;
      return res.status(200).json(responseBody);
    }

    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server_error', message: 'Final exam service unavailable' });
  }
}
